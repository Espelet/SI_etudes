"""Read-only inventory. Declared schema is reproducible; --live adds catalog evidence."""

import argparse
import ast
import json
from pathlib import Path
from typing import Any

from sqlalchemy import CheckConstraint, ForeignKeyConstraint, UniqueConstraint, text

import app.db.models  # noqa: F401
from app.db.base import Base


def declared_inventory() -> dict[str, Any]:
    root = Path(__file__).resolve().parents[1]
    histories = []
    for path in sorted((root / "alembic/versions").glob("*.py")):
        module = ast.parse(path.read_text())
        operations = []
        for node in module.body:
            if isinstance(node, ast.FunctionDef) and node.name in ("upgrade", "downgrade"):
                for call in ast.walk(node):
                    if (
                        isinstance(call, ast.Call)
                        and isinstance(call.func, ast.Attribute)
                        and isinstance(call.func.value, ast.Name)
                        and call.func.value.id == "op"
                    ):
                        literals = []
                        for arg in call.args[:2]:
                            try:
                                value = ast.literal_eval(arg)
                                if isinstance(value, (str, int)):
                                    literals.append(value)
                            except (ValueError, TypeError):
                                pass
                        operations.append(
                            {
                                "direction": node.name,
                                "operation": call.func.attr,
                                "arguments": literals,
                            }
                        )
        histories.append({"file": str(path.relative_to(root)), "operations": operations})
    files = {str(p.relative_to(root)): p.read_text() for p in (root / "app").rglob("*.py")}
    tables = []
    for table in sorted(Base.metadata.tables.values(), key=lambda t: t.name):
        model = next(
            (
                m.class_.__name__
                for m in Base.registry.mappers
                if getattr(m.local_table, "name", None) == table.name
            ),
            table.name,
        )
        columns = [
            {
                "name": c.name,
                "type": str(c.type),
                "nullable": c.nullable,
                "primary_key": c.primary_key,
                "server_default": str(c.server_default.arg)
                if c.server_default is not None and hasattr(c.server_default, "arg")
                else None,
                "identity": c.identity is not None,
            }
            for c in table.columns
        ]
        constraints = []
        for c in table.constraints:
            if isinstance(c, ForeignKeyConstraint):
                constraints.append(
                    {
                        "kind": "foreign_key",
                        "name": c.name,
                        "columns": list(c.columns.keys()),
                        "references": [e.target_fullname for e in c.elements],
                        "ondelete": c.ondelete,
                    }
                )
            elif isinstance(c, CheckConstraint):
                constraints.append({"kind": "check", "name": c.name, "expression": str(c.sqltext)})
            elif isinstance(c, UniqueConstraint):
                constraints.append(
                    {"kind": "unique", "name": c.name, "columns": list(c.columns.keys())}
                )
        tables.append(
            {
                "schema": table.schema or "public",
                "name": table.name,
                "model": model,
                "columns": columns,
                "primary_key": list(table.primary_key.columns.keys()),
                "constraints": sorted(constraints, key=lambda c: json.dumps(c, sort_keys=True)),
                "indexes": [
                    {"name": i.name, "columns": list(i.columns.keys()), "unique": i.unique}
                    for i in sorted(table.indexes, key=lambda i: i.name or "")
                ],
                "code_references": sorted(
                    p for p, source in files.items() if model in source or table.name in source
                ),
                "runtime_usage": "non mesuré",
            }
        )
    return {
        "evidence": "SQLAlchemy déclaré et sources Alembic ; pas une observation PostgreSQL",
        "schema": "public par défaut ; aucun schéma métier séparé déclaré",
        "tables": tables,
        "migration_history": histories,
        "sql_only_objects": [
            {"name": "check_study_distribution", "kind": "function", "migration": "0023"},
            {
                "name": "study_distribution_complete",
                "kind": "constraint trigger",
                "migration": "0023",
            },
            {
                "name": "document_numbers_id_seq",
                "kind": "identity sequence (nom à vérifier en base)",
                "migration": "0013",
            },
        ],
        ("views_materialized_views_partitions"): (
            "aucun objet de ce type déclaré dans les migrations examinées"
        ),
    }


def live_inventory() -> dict[str, Any]:
    from app.core.config import Settings
    from app.db.session import build_engine

    engine = build_engine(Settings())
    queries = {
        "databases": "SELECT datname FROM pg_database WHERE NOT datistemplate",
        ("schemas"): (
            "SELECT nspname FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' "
            "AND nspname <> 'information_schema'"
        ),
        "relations": """SELECT n.nspname AS schema, c.relname, c.relkind,
            pg_total_relation_size(c.oid) AS bytes, pg_get_userbyid(c.relowner) AS owner
            FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
            WHERE n.nspname NOT LIKE 'pg_%' AND n.nspname <> 'information_schema'""",
        ("columns"): (
            "SELECT table_schema, table_name, column_name, data_type, "
            "udt_name, is_nullable, column_default, is_identity FROM "
            "information_schema.columns WHERE table_schema NOT IN "
            "('pg_catalog','information_schema')"
        ),
        ("constraints"): """SELECT n.nspname AS schema, c.conname, c.contype,
            c.conrelid::regclass::text AS relation,
            c.convalidated, pg_get_constraintdef(c.oid) AS definition FROM pg_constraint c
            JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname NOT LIKE 'pg_%'""",
        ("indexes"): (
            "SELECT schemaname, tablename, indexname, indexdef FROM pg_indexes"
            " WHERE schemaname NOT IN ('pg_catalog','information_schema')"
        ),
        ("index_usage"): (
            "SELECT schemaname, relname, indexrelname, idx_scan, idx_tup_read "
            "FROM pg_stat_user_indexes"
        ),
        ("table_usage"): (
            "SELECT schemaname, relname, seq_scan, idx_scan, n_live_tup, "
            "n_dead_tup, last_analyze FROM pg_stat_user_tables"
        ),
        ("statistics_since"): (
            "SELECT datname, stats_reset FROM pg_stat_database WHERE datname=current_database()"
        ),
        ("views"): (
            "SELECT schemaname, viewname, definition FROM pg_views WHERE "
            "schemaname NOT IN ('pg_catalog','information_schema')"
        ),
        ("materialized_views"): (
            "SELECT schemaname, matviewname, ispopulated, definition FROM pg_matviews"
        ),
        ("sequences"): (
            "SELECT schemaname, sequencename, data_type, start_value, "
            "min_value, max_value, increment_by, cycle FROM pg_sequences"
        ),
        "routines": """SELECT n.nspname AS schema, p.proname, p.prokind, p.prosecdef,
            pg_get_function_identity_arguments(p.oid) AS arguments FROM pg_proc p
            JOIN pg_namespace n ON n.oid=p.pronamespace
            WHERE n.nspname NOT LIKE 'pg_%' AND n.nspname <> 'information_schema'""",
        ("triggers"): (
            "SELECT tgrelid::regclass::text AS relation, tgname, "
            "pg_get_triggerdef(oid) AS definition FROM pg_trigger WHERE NOT "
            "tgisinternal"
        ),
        ("partitions"): (
            "SELECT partrelid::regclass::text AS relation, "
            "pg_get_partkeydef(partrelid) AS key FROM pg_partitioned_table"
        ),
        ("enum_types"): (
            "SELECT n.nspname AS schema, t.typname, e.enumlabel, "
            "e.enumsortorder FROM pg_enum e JOIN pg_type t ON "
            "t.oid=e.enumtypid JOIN pg_namespace n ON n.oid=t.typnamespace"
        ),
        ("grants"): (
            "SELECT table_schema, table_name, grantee, privilege_type FROM "
            "information_schema.role_table_grants WHERE table_schema NOT IN "
            "('pg_catalog','information_schema')"
        ),
        "row_security": "SELECT schemaname, tablename, policyname, roles, cmd FROM pg_policies",
        (
            "consumed_hours_drift"
        ): """SELECT count(*) AS affected_studies FROM studies s WHERE s.consumed_hours <>
            (SELECT coalesce(sum(t.hours),0) FROM time_entries t WHERE t.study_id=s.id)""",
        ("user_skill_inconsistency"): (
            "SELECT count(*) AS affected_users FROM (SELECT user_id FROM "
            "user_skills GROUP BY user_id HAVING count(*) > 2 OR "
            "sum(percentage)>100) x"
        ),
        ("site_section_inconsistency"): (
            "SELECT count(*) AS affected_studies FROM studies s JOIN sections "
            "x ON x.id=s.section_id WHERE s.site_id<>x.site_id"
        ),
        ("duplicate_daily_targets"): (
            "SELECT count(*) AS groups FROM (SELECT user_id, entry_date, "
            "study_id, category_id FROM time_entries GROUP BY "
            "user_id,entry_date,study_id,category_id HAVING count(*)>1) x"
        ),
    }
    try:
        with engine.connect() as connection:
            connection.execute(text("SET TRANSACTION READ ONLY"))
            connection.execute(text("SET LOCAL statement_timeout = '30s'"))
            return {
                key: [dict(row) for row in connection.execute(text(query)).mappings()]
                for key, query in queries.items()
            }
    finally:
        engine.dispose()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    report = declared_inventory()
    if args.live:
        report["live"] = live_inventory()
    Path(args.output).write_text(
        json.dumps(report, ensure_ascii=False, indent=2, default=str) + "\n"
    )


if __name__ == "__main__":
    main()
