import Image from "next/image";

export default function Home() {
  const products = [
    {
      id: 1,
      name: "Organic Cotton T-Shirt",
      price: "$29.99",
      image: "/window.svg",
      category: "Clothing",
    },
    {
      id: 2,
      name: "Wooden Watch",
      price: "$89.99",
      image: "/globe.svg",
      category: "Accessories",
    },
    {
      id: 3,
      name: "Bamboo Sunglasses",
      price: "$45.99",
      image: "/file.svg",
      category: "Accessories",
    },
    {
      id: 4,
      name: "Handwoven Bag",
      price: "$35.00",
      image: "/next.svg",
      category: "Bag",
    },
  ];

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-black dark:text-zinc-50 mb-4">
            AngkorStore
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
            Discover handcrafted treasures from Cambodia and beyond
          </p>
        </header>

        <div className="flex flex-wrap gap-6 justify-center">
          {products.map((product) => (
            <div
              key={product.id}
              className="w-full sm:w-1/2 lg:w-1/3 group bg-white dark:bg-black border border-zinc-200 dark:border-zinc-700 rounded-lg overflow-hidden hover:shadow-lg hover:shadow-zinc-200/40 transition-shadow"
            >
              <Image
                className="h-48 w-full object-cover dark:invert"
                src={product.image}
                alt={product.name}
                width={500}
                height={400}
                loading="lazy"
              />
              <div className="p-4">
                <h3 className="text-xl font-medium text-black dark:text-zinc-50 mb-2">
                  {product.name}
                </h3>
                <p className="text-zinc-500 text-sm mb-3">
                  {product.category}
                </p>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-black dark:text-zinc-50">
                    {product.price}
                  </span>
                  <button
                    className="text-zinc-600 text-sm font-medium dark:text-zinc-400 hover:underline"
                  >
                    View
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}