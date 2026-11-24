"""One source for required study skills and percentage distribution."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from alembic import op

revision = "0023"
down_revision = "0022"


def upgrade() -> None:
    # Reject inconsistent legacy data rather than silently choosing a conflicting source.
    op.execute("""DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM studies s WHERE jsonb_array_length(s.skill_distribution) > 0 AND (
          jsonb_array_length(s.skill_distribution) <> 2 OR
          (SELECT count(DISTINCT x->>'skill_id')
           FROM jsonb_array_elements(s.skill_distribution) x) <> 2 OR
          (SELECT sum((x->>'percentage')::numeric)
           FROM jsonb_array_elements(s.skill_distribution) x) IS DISTINCT FROM 100 OR
          EXISTS (SELECT 1 FROM jsonb_array_elements(s.skill_distribution) x
                  WHERE NOT (x ? 'skill_id' AND x ? 'percentage') OR
                    x->>'percentage' IS NULL OR x->>'skill_id' IS NULL OR
                    (x->>'percentage')::numeric <> round((x->>'percentage')::numeric, 2) OR
                    (x->>'percentage')::numeric NOT BETWEEN 0 AND 100 OR
                    NOT EXISTS (SELECT 1 FROM study_required_skills r
                      WHERE r.study_id=s.id AND r.skill_id=(x->>'skill_id')::uuid)) OR
          (SELECT count(*) FROM study_required_skills r WHERE r.study_id=s.id) <> 2
        )
      ) THEN RAISE EXCEPTION 'Ventilations incohérentes : corriger avant migration 0023'; END IF;
    END $$""")
    op.add_column("study_required_skills", sa.Column("percentage", sa.Numeric(5, 2), nullable=True))
    op.create_check_constraint(
        "study_skill_percentage_bounds",
        "study_required_skills",
        "percentage >= 0 AND percentage <= 100",
    )
    op.execute("""UPDATE study_required_skills r SET percentage=(x->>'percentage')::numeric
      FROM studies s CROSS JOIN LATERAL jsonb_array_elements(s.skill_distribution) x
      WHERE r.study_id=s.id AND r.skill_id=(x->>'skill_id')::uuid""")
    op.drop_column("studies", "skill_distribution")
    op.execute("""CREATE FUNCTION check_study_distribution() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE sid uuid; n integer; valued integer; total numeric;
    BEGIN
      FOR sid IN SELECT DISTINCT unnest(ARRAY[
        CASE WHEN TG_OP <> 'INSERT' THEN OLD.study_id END,
        CASE WHEN TG_OP <> 'DELETE' THEN NEW.study_id END]) LOOP
        SELECT count(*), count(percentage), sum(percentage) INTO n, valued, total
          FROM study_required_skills WHERE study_id=sid;
        IF valued > 0 AND (n <> 2 OR valued <> 2 OR total <> 100) THEN
          RAISE EXCEPTION 'La ventilation exige deux spécialités et 100 pour cent';
        END IF;
      END LOOP;
      RETURN NULL;
    END $$""")
    op.execute("""CREATE CONSTRAINT TRIGGER study_distribution_complete
      AFTER INSERT OR UPDATE OR DELETE ON study_required_skills
      DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_study_distribution()""")


def downgrade() -> None:
    op.execute("DROP TRIGGER study_distribution_complete ON study_required_skills")
    op.execute("DROP FUNCTION check_study_distribution()")
    op.add_column(
        "studies", sa.Column("skill_distribution", JSONB(), nullable=False, server_default="[]")
    )
    op.execute("""UPDATE studies s SET skill_distribution = q.shares FROM (
      SELECT study_id, jsonb_agg(jsonb_build_object('skill_id', skill_id::text,
        'percentage', percentage::text) ORDER BY skill_id) AS shares
      FROM study_required_skills WHERE percentage IS NOT NULL GROUP BY study_id
    ) q WHERE q.study_id=s.id""")
    op.drop_constraint("study_skill_percentage_bounds", "study_required_skills", type_="check")
    op.drop_column("study_required_skills", "percentage")
