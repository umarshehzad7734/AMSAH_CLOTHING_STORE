/**
 * Stand-in for the `server-only` package so the standalone check scripts can
 * import server modules. `server-only` deliberately throws outside a React
 * Server Component, which is right for the app but blocks a plain Node script.
 */
export {};
