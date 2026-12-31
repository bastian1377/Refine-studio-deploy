export const SHOP_ADDRESS = "412 W 10th St, Odessa, TX 79761"

const destination = encodeURIComponent(SHOP_ADDRESS)

// Both links leave out the starting point, so the map app uses the visitor's own location.
// Apple's newer /directions links need iOS 18.4, so this uses the older form that every iPhone opens.
export const APPLE_MAPS_URL = `https://maps.apple.com/?daddr=${destination}&dirflg=d`
export const GOOGLE_MAPS_URL = `https://www.google.com/maps/dir/?api=1&destination=${destination}`
