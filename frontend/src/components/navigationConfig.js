export const FARMER_NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', iconKey: 'dashboard' },
  { to: '/my-produce', label: 'My produce', iconKey: 'produce' },
  { to: '/orders', label: 'Orders received', iconKey: 'orders' },
  { to: '/price-insights', label: 'Price insights', iconKey: 'price-insights' },
  { to: '/messages', label: 'Messages', iconKey: 'messages' },
  { to: '/deliveries', label: 'Deliveries', iconKey: 'deliveries' },
  { to: '/help', label: 'Help & support', iconKey: 'help' },
]

export const BUYER_NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', iconKey: 'dashboard' },
  { to: '/browse', label: 'Browse produce', iconKey: 'browse' },
  { to: '/orders', label: 'My orders', iconKey: 'orders' },
  { to: '/messages', label: 'Messages', iconKey: 'messages' },
  { to: '/profile', label: 'Profile', iconKey: 'profile' },
  { to: '/help', label: 'Help & support', iconKey: 'help' },
]

export const DEFAULT_NAV_ITEMS = [
  { to: '/', label: 'Home', iconKey: 'home' },
  { to: '/dashboard', label: 'Dashboard', iconKey: 'dashboard' },
  { to: '/profile', label: 'Profile', iconKey: 'profile' },
]

export function getNavItemsForRole(role) {
  if (role === 'farmer') return FARMER_NAV_ITEMS
  if (role === 'buyer') return BUYER_NAV_ITEMS
  return DEFAULT_NAV_ITEMS
}

export function getPageTitle(pathname, role) {
  const navItems = getNavItemsForRole(role)
  const activeItem = navItems.find((item) => item.to === pathname)
  return activeItem?.label || 'Agri Market ZW'
}
