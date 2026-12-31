export const SHOP_STREET = "412 W 10th St, Suite C"
export const SHOP_CITY = "Odessa, TX 79761"
export const SHOP_ADDRESS = `${SHOP_STREET}, ${SHOP_CITY}`

// Map apps route to the building, so the suite is left out here to keep the address easy to match
const destination = encodeURIComponent("412 W 10th St, Odessa, TX 79761")

// Both links leave out the starting point, so the map app uses the visitor's own location.
// Apple's newer /directions links need iOS 18.4, so this uses the older form that every iPhone opens.
export const APPLE_MAPS_URL = `https://maps.apple.com/?daddr=${destination}&dirflg=d`
export const GOOGLE_MAPS_URL = `https://www.google.com/maps/dir/?api=1&destination=${destination}`
