// 05 Index sheet: Flowty's icon-button hover on every icon button. A circle starts at
// the pointer, grows to cover the button and shrinks back toward where it left.
(function () {
	document.querySelectorAll(".ibtn").forEach((btn) => {
		const dot = document.createElement("span");
		dot.className = "fill";
		btn.prepend(dot);
		const move = (s) => {
			const a = btn.getBoundingClientRect();
			const l = ((s.clientX - a.left) / a.width) * 100, c = ((s.clientY - a.top) / a.height) * 100;
			const f = Math.max(s.clientX - a.left, a.right - s.clientX), d = Math.max(s.clientY - a.top, a.bottom - s.clientY);
			const u = (Math.sqrt(f * f + d * d) * 2) / a.width * 100 + 15;
			dot.style.left = `${l.toFixed(1)}%`; dot.style.top = `${c.toFixed(1)}%`; dot.style.width = `${u.toFixed(1)}%`;
			dot.style.transform = s.type === "mouseenter" ? "translate(-50%, -50%) scale(1)" : "translate(-50%, -50%) scale(0)";
		};
		btn.addEventListener("mouseenter", move);
		btn.addEventListener("mouseleave", move);
	});
	// Rows settle in from the hairlines on load.
	document.querySelectorAll(".phone").forEach((phone) => {
		gsap.from(phone.querySelectorAll(".body > *, .table li, .rows li"), { y: 12, autoAlpha: 0, duration: 0.6, stagger: 0.03, ease: "power2.out", delay: 0.1 });
	});
})();
