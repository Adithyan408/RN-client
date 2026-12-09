import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-black text-white py-12 mt-12">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8 mb-8">
          <div className="space-y-4">
            <h3 className="text-2xl font-bold">ReadNest</h3>
            <p className="text-gray-400 text-sm">Get special Offers</p>
            <div className="relative max-w-xs lg:max-w-full">
              <input
                type="email"
                placeholder="Enter your email"
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-sm focus:outline-none focus:border-orange-500 transition-all"
              />
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-5 text-lg lg:text-base">Support</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-center gap-2">
                <i className="fas fa-envelope text-xs" />
                readnest@support.com
              </li>
              <li className="flex items-center gap-2">
                <i className="fas fa-phone text-xs" />
                +91 8921614356
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-5 text-lg lg:text-base">Account</h4>
            <ul className="grid grid-cols-2 gap-y-3 gap-x-4 md:block md:space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/account" className="hover:text-white transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Login / Register
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Cart
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Shop
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-5 text-lg lg:text-base">Quick Link</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 mt-8 text-center">
          <p className="text-gray-500 text-xs">
            &copy; 2026 ReadNest. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
