/**
 * InfoOrigin / StaffingOrigin Scraper — PERMANENTLY DISABLED.
 * Kept as a safe no-op stub so any legacy import cannot re-enable InfoOrigin sourcing.
 */
export async function scrapeInfoOrigin(logger = console.log) {
  logger('InfoOrigin scraping is permanently disabled. Returning 0 jobs.');
  return {
    status: 'disabled',
    source: 'InfoOrigin',
    jobs: [],
    total_found: 0,
    message: 'InfoOrigin sourcing has been permanently disabled.'
  };
}
