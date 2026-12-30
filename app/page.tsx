import { HomePage } from "@/components/home-page"
import { getSiteContent } from "@/lib/site-data"

// Saving in the dashboard updates this page at once. This is only a backstop, in seconds.
export const revalidate = 300

export default async function Page() {
  return <HomePage content={await getSiteContent()} />
}
