export const addToCart = (product, cart, setCart) => {
    const existing = cart.find(c => c.id === product.id);
    if (existing) {
        setCart(cart.map(c => c.id === product.id ? {...c, quantity: c.quantity + 1} : c));
    } else {
        setCart([...cart, { ...product, quantity: 1 }]);
    }
    alert(`${product.title} добавлен в корзину!`);
};