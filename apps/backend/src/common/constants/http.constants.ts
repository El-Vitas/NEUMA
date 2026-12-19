export const HTTP_STATUS_CREATED = 201;
export const HTTP_STATUS_NO_CONTENT = 204;
export const HTTP_STATUS_PAYLOAD_TOO_LARGE = 413;
/** What the API accepts as a JSON body, except on the route that takes files inside it. */
export const HTTP_JSON_BODY_LIMIT_BYTES = 1024 * 1024;
export const HTTP_JSON_CONTENT_TYPE = /^application\/json\s*(?:;|$)/i;
export const UNKNOWN_CLIENT_ADDRESS = 'unknown';
export const CACHE_CONTROL_HEADER = 'Cache-Control';
export const CACHE_CONTROL_NO_STORE = 'no-store';
