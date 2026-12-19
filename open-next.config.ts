import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Pages that read the database are rendered per request (force-dynamic), so no incremental cache is needed.
export default defineCloudflareConfig({});
