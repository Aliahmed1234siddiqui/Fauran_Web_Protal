/** Small "fly to cart" animation: a dot with the product image glides from where it was added to the cart button. */
export function flyToCart(fromRect, imageSrc) {
  // the top-bar cart on desktop, the tab-bar cart on phones: use whichever is visible
  const target = [...document.querySelectorAll("[data-cart-button]")].find((el) => el.offsetParent !== null);
  if (!target || !fromRect || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const to = target.getBoundingClientRect();
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    position: "fixed",
    zIndex: 9999,
    left: `${fromRect.left + fromRect.width / 2 - 28}px`,
    top: `${fromRect.top + fromRect.height / 2 - 28}px`,
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    background: imageSrc ? `#fff url(${imageSrc}) center/contain no-repeat` : "#fdae8b",
    boxShadow: "0 6px 20px rgba(0,0,0,.3)",
    pointerEvents: "none",
  });
  document.body.appendChild(el);
  const dx = to.left + to.width / 2 - (fromRect.left + fromRect.width / 2);
  const dy = to.top + to.height / 2 - (fromRect.top + fromRect.height / 2);
  const anim = el.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(.8)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: 0.4 },
    ],
    { duration: 750, easing: "cubic-bezier(.5,0,.3,1)" }
  );
  anim.onfinish = () => {
    el.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 300 });
  };
}
