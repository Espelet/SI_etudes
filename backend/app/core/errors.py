"""Domain failures translated into HTTP responses by the application boundary."""


class DomainError(Exception):
    def __init__(self, status: int, message: str) -> None:
        self.status = status
        self.message = message
        super().__init__(message)
