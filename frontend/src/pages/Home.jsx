import React, { useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';


const Home = () => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [catRes, prodRes] = await Promise.all([
          fetch('/api/categories/'),
          fetch('/api/products/')
        ]);

        if (!catRes.ok || !prodRes.ok) {
          throw new Error('Failed to fetch data from the server.');
        }

        const catData = await catRes.json();
        const prodData = await prodRes.json();

        setCategories(catData);
        setProducts(prodData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Header />

      {/* Main Content Area */}
      <main className="flex-grow pt-[132px] pb-[60px]">
        {/* Banner Space Placeholder */}
        <div className="w-full bg-gray-900 flex flex-col items-center justify-center relative min-h-[450px]">
          {/* Mock Banner content just to mimic space and colors of the reference */}
          <div className="absolute inset-0 bg-gradient-to-b from-gray-900 to-black overflow-hidden flex flex-col items-center justify-center">

            <div className="text-white text-2xl font-bold mb-4 opacity-50 border-2 border-dashed border-gray-600 p-8 rounded-lg">
              Banner Space
            </div>

            {/* Carousel dots placeholder */}
            <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-gray-800"></div>
              <div className="w-2 h-2 rounded-full bg-gray-400"></div>
              <div className="w-2 h-2 rounded-full bg-gray-400"></div>
              <div className="w-2 h-2 rounded-full bg-gray-400"></div>
              <div className="w-2 h-2 rounded-full bg-gray-400"></div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500 font-medium">Loading catalog...</div>
        ) : error ? (
          <div className="p-12 text-center text-red-500 font-medium">Error: {error}</div>
        ) : (
          <>
            {/* Categories Section */}
            <div className="p-4 bg-white mt-2">
              <h2 className="text-lg font-bold mb-4">Categories</h2>
              {categories.length === 0 ? (
                <div className="text-gray-400 text-sm text-center py-4">No categories found.</div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {categories.map((category) => (
                    <div key={category.id} className="bg-white rounded-2xl flex flex-col items-center justify-center p-4 border border-gray-100 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] hover:shadow-[0_8px_20px_-6px_rgba(0,0,0,0.15)] transition-all duration-300 ease-in-out cursor-pointer group">
                      <div className="w-16 h-16 mb-3 overflow-hidden rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform duration-300">
                        {category.image_path ? (
                          <img
                            src={category.image_path}
                            alt={category.title}
                            className="w-full h-full object-cover mix-blend-multiply"
                          />
                        ) : (
                          <span className="text-gray-300 text-xs font-medium">Icon</span>
                        )}
                      </div>
                      <span className="font-semibold text-gray-800 text-center text-[13px] leading-tight group-hover:text-blue-600 transition-colors duration-200">{category.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Products Section */}
            <div className="p-4 bg-white mt-2">
              <h2 className="text-lg font-bold mb-4">Trending Products</h2>
              {products.length === 0 ? (
                <div className="text-gray-400 text-sm text-center py-4">No products found.</div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {products.map((product) => (
                    <div key={product.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm flex flex-col">
                      {/* Product Image Placeholder */}
                      <div className="h-40 bg-gray-100 flex items-center justify-center relative">
                        <span className="text-gray-400 text-xs font-medium">No Image</span>
                      </div>
                      <div className="p-3 flex flex-col flex-grow">
                        <h3 className="text-sm font-bold text-gray-800 line-clamp-1">{product.title}</h3>
                        <p className="text-[11px] text-gray-500 line-clamp-2 mt-1 flex-grow">{product.description}</p>
                        <div className="mt-2 flex items-center space-x-1.5">
                          <span className="text-sm font-extrabold text-gray-900">₹{Number(product.discounted_price).toFixed(2)}</span>
                          {product.actual_price > product.discounted_price && (
                            <span className="text-[10px] text-gray-400 line-through">₹{Number(product.actual_price).toFixed(2)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default Home;
