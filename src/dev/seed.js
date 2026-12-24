/** DEV ONLY. `?dev=1` fills the app with sample data so the logged-in pages can be previewed without the backend. */
import { useAuth } from "../store/auth.js";
import { useUi } from "../store/ui.js";

const SAMPLE = {
  "Atta, Daal & Chaawal": ["Atta 5kg", "Basmati Rice 5kg", "Daal Chana 1kg", "Daal Masoor 1kg", "Daal Moong 1kg", "Sugar 1kg", "Salt 800g", "Besan 1kg", "Sella Rice 5kg", "Daal Mash 1kg", "Maida 2kg", "Sooji 1kg", "Red Beans 1kg", "Chickpeas 1kg", "Wheat Flour 10kg", "Rice 1121 5kg", "Daal Arhar 1kg", "Barley 500g", "Oats 500g", "Corn Flour 400g"],
  "Dairy, Breads & Eggs": ["Milk 1L", "Yogurt 500g", "Eggs Dozen", "Butter 200g", "Cheese Slices", "Bread Large", "Cream 200ml", "Paratha Pack", "Rusk Pack", "Milk 500ml", "Lassi 1L", "Cheese Spread"],
  "Cold Drinks & Juices": ["Cola 1.5L", "Lemon Soda 1.5L", "Orange Juice 1L", "Mango Juice 1L", "Water 1.5L", "Apple Juice 1L", "Energy Drink 250ml", "Cola 500ml", "Iced Tea 1L", "Mineral Water 6L", "Squash 800ml", "Rooh Afza 800ml"],
  Snacks: ["Potato Chips", "Masala Chips", "Biscuits Pack", "Chocolate Bar", "Popcorn", "Nimko 200g", "Cookies", "Wafers", "Peanuts 250g", "Namak Para", "Instant Noodles", "Crackers"],
  "Frozen Food": ["Chicken Nuggets", "French Fries 1kg", "Samosa Pack", "Paratha Frozen", "Ice Cream Tub", "Kebab Pack", "Frozen Peas 500g", "Spring Rolls"],
  "Fruits and Vegetables": ["Tomato 1kg", "Onion 1kg", "Potato 1kg", "Banana Dozen", "Apple 1kg", "Orange 1kg", "Lemon 250g", "Cucumber 500g", "Carrot 500g", "Garlic 250g", "Ginger 250g", "Mango 1kg"],
  "Bath & Body": ["Soap Bar", "Shampoo 400ml", "Toothpaste 150g", "Body Lotion", "Face Wash", "Hair Oil 200ml", "Deodorant", "Hand Wash 250ml"],
  "Cleaning Essentials": ["Dish Wash Liquid", "Detergent 1kg", "Floor Cleaner 1L", "Bleach 750ml", "Tissue Box", "Garbage Bags", "Glass Cleaner", "Sponge Pack"],
};

export function sampleCategories() {
  let n = 0;
  return Object.entries(SAMPLE).map(([name, items], ci) => ({
    _id: `cat${ci}`,
    name,
    products: items.map((item) => {
      n += 1;
      const price = 80 + ((n * 37) % 900);
      return {
        _id: `prod${n}`,
        name: item.replace(/ \S*(kg|g|L|ml)$/, ""),
        unit: item.match(/\S*(kg|g|L|ml)$/)?.[0] || "pcs",
        brand: ["Fauran", "National", "Shan", "Olpers"][n % 4],
        price,
        discountPrice: n % 5 === 0 ? Math.round(price * 0.8) : null,
        stock: n % 11 === 0 ? 0 : n % 7 === 0 ? 3 : 5 + ((n * 3) % 40),
        images: [],
        tags: [],
        category: `cat${ci}`,
        vendor: "v1",
      };
    }),
  }));
}

export function seedDev(queryClient) {
  const params = new URLSearchParams(window.location.search);
  if (params.get("dev") !== "1") return;
  if (params.get("view")) localStorage.setItem("fauran_view", params.get("view"));

  useAuth.getState().setSession({ accessToken: "dev-token", user: { name: "Ali Siddiqui", email: "ali@example.com", role: "customer" } });

  const categories = sampleCategories();
  const all = categories.flatMap((c) => c.products);
  const store = { _id: "v1", vendorId: "VEN1", storeName: "Al-Madina Kiryana Store", isOpen: true, openingTime: "09:00", closingTime: "23:00", rating: 4.6, distanceKm: 1.2, storeLogo: "" };
  const pick = (id, quantity) => {
    const p = all.find((x) => x._id === id);
    return { _id: `item-${id}`, product: p, name: p.name, quantity, price: p.discountPrice || p.price };
  };
  const items = [pick("prod5", 2), pick("prod14", 1), pick("prod22", 3), pick("prod30", 1)];
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const cart = { _id: "c1", vendor: { _id: "v1", storeName: store.storeName }, items, subtotal, minOrderAmount: 400, maxOrderAmount: 4000, canCheckout: true, amountToMinimum: 0, freeDeliveryAbove: 2500, freeDelivery: subtotal >= 2500, amountToFreeDelivery: Math.max(0, 2500 - subtotal) };
  const addresses = [
    { _id: "a1", label: "home", addressLine: "House 12, Block 13-D, Gulshan-e-Iqbal", city: "Karachi", isDefault: true, store, storeDistanceKm: 1.2 },
    { _id: "a2", label: "work", addressLine: "Office 4, Clifton Block 5", city: "Karachi", isDefault: false, store: { _id: "v2", storeName: "Clifton Fresh Mart" }, storeDistanceKm: 2.4 },
  ];
  const order = { _id: "o1", orderId: "ORD202611110001", vendor: { storeName: store.storeName }, status: "on_the_way", paymentMethod: "cod", paymentStatus: "pending", createdAt: new Date().toISOString(), items: items.map((i) => ({ _id: i._id, name: i.name, quantity: i.quantity, price: i.price })), subtotal, deliveryFee: 120, totalAmount: subtotal + 120, deliveryOtp: "4821", deliveryAddress: { addressLine: addresses[0].addressLine }, rider: { name: "Hamza Ali", phone: "03001234567" }, statusHistory: ["placed", "accepted", "preparing", "ready", "rider_assigned", "picked_up", "on_the_way"].map((s, i) => ({ status: s, timestamp: new Date(Date.now() - (8 - i) * 120000).toISOString() })) };

  queryClient.setDefaultOptions({ queries: { staleTime: Infinity, retry: false } });
  queryClient.setQueryData(["store", "me"], { address: addresses[0], store, reason: null });
  queryClient.setQueryData(["catalog", "me"], { store, categories });
  queryClient.setQueryData(["cart"], cart);
  queryClient.setQueryData(["addresses"], addresses);
  queryClient.setQueryData(["orders"], [order, { ...order, _id: "o2", status: "delivered", totalAmount: 1480 }]);
  queryClient.setQueryData(["order", "o1"], { order, liveEta: { distanceKm: 1.1, durationMin: 6 } });

  // ?cart=1 opens the cart drawer, ?product=prod5 opens a product card
  if (params.get("cart") === "1") useUi.getState().openCart();
  const wanted = params.get("product");
  if (wanted) useUi.getState().openProduct(all.find((p) => p._id === wanted));
}
