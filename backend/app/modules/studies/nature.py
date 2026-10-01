"""Single business classification of study nature, shared by validation and persistence."""

from enum import StrEnum


class StudyNature(StrEnum):
    RAC = "RAC"
    ETO = "ETO"
    PRODUCTION = "Ingénierie de production"
    INNOVATION_MCO = "Innovation/MCO-T"
    INNOVATION_OTHER = "Innovation/Hors MCO-T"
    EXPERTISE = "Expertise technique"
