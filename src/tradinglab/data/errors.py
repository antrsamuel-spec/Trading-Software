"""Data-layer errors. Every message must tell the user what to do next."""
from __future__ import annotations


class DataError(Exception):
    """Base class for expected, user-facing data problems."""

    http_status = 500
    code = "data_error"


class UnknownSymbol(DataError):
    http_status = 404
    code = "unknown_symbol"


class UnsupportedInterval(DataError):
    http_status = 400
    code = "unsupported_interval"


class UnknownSource(DataError):
    http_status = 400
    code = "unknown_source"


class MissingApiKey(DataError):
    http_status = 503
    code = "missing_api_key"


class DependencyMissing(DataError):
    http_status = 503
    code = "dependency_missing"


class DataLimitExceeded(DataError):
    http_status = 422
    code = "data_limit_exceeded"


class CostLimitExceeded(DataError):
    http_status = 422
    code = "cost_limit_exceeded"


class ProviderError(DataError):
    http_status = 502
    code = "provider_error"


class NoDataAvailable(DataError):
    http_status = 404
    code = "no_data"


class InvalidRequest(DataError):
    http_status = 400
    code = "invalid_request"


class NotFound(DataError):
    http_status = 404
    code = "not_found"


class TradeDataNotConfigured(DataError):
    http_status = 503
    code = "trade_data_not_configured"


class OptionsDataNotConfigured(DataError):
    http_status = 503
    code = "options_data_not_configured"


class RollError(DataError):
    http_status = 500
    code = "roll_error"
