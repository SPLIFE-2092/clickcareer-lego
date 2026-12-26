window.CC_CART = (function () {
  const KEY = "cc_lab_cart";
  const EXCLUDED = ["safety-goggles", "safety-gloves"]; // Always on table, never in cart

  function getCart() {
    try {
      const raw = localStorage.getItem(KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((id) => !EXCLUDED.includes(id)) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCart(arr) {
    const clean = [...new Set(arr)].filter((id) => !EXCLUDED.includes(id));
    localStorage.setItem(KEY, JSON.stringify(clean));
    return clean;
  }

  return {
    getCart,
    has(id) {
      return getCart().includes(id);
    },
    add(id) {
      if (EXCLUDED.includes(id)) return getCart();
      return saveCart([...getCart(), id]);
    },
    remove(id) {
      return saveCart(getCart().filter((x) => x !== id));
    },
    toggle(id) {
      return this.has(id) ? this.remove(id) : this.add(id);
    },
    setPreset(ids) {
      return saveCart(ids);
    },
    clear() {
      return saveCart([]);
    },
    count() {
      return getCart().length;
    }
  };
})();
