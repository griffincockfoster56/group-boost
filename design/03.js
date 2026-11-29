// 03 Morph dock: port of Flowty's Menu open/close timelines (compact branch).
// Closed: panel 280px wide, clipped to its 56px bar, radius 18.
// Open: panel widens to min(358, phone - 32), clip opens to the full panel, radius 30,
// panel rises to make room for the separate close button. Ease "moyra".
(function () {
	CustomEase.create("moyra", "0.625, 0.05, 0, 1");
	gsap.defaults({ ease: "moyra", duration: 0.6 });

	const CLOSED_W = 280, BAR_H = 56, R_CLOSED = 18, R_OPEN = 30, RISE = -64;

	document.querySelectorAll(".dock").forEach((dock) => {
		const phone = dock.closest(".phone");
		const panel = dock.querySelector(".dock-panel");
		const bar = dock.querySelector(".dock-bar");
		const barKids = [...bar.children];
		const opened = dock.querySelector(".dock-open");
		const items = [...opened.querySelectorAll(".dock-links a, .dock-extras a")];
		const cta = opened.querySelector(".dock-cta");
		const closeBtn = dock.querySelector(".dock-close");
		const backdrop = phone.querySelector(".dock-backdrop");
		const burger = dock.querySelector(".dock-burger");
		let isOpen = false, tl = null;

		const H = { top: 0, right: 0, bottom: 0, left: 0, radius: R_CLOSED };
		const paint = () => (panel.style.clipPath = `inset(${H.top}px ${H.right}px ${H.bottom}px ${H.left}px round ${H.radius}px)`);
		const openW = () => Math.min(358, phone.offsetWidth - 32);
		const closedGeom = () => ({ top: panel.offsetHeight - BAR_H, right: 0, bottom: 0, left: 0, radius: R_CLOSED });
		const openGeom = () => ({ top: 0, right: 0, bottom: 0, left: 0, radius: R_OPEN });
		Object.assign(H, closedGeom());
		paint();

		function open() {
			if (isOpen) return;
			isOpen = true;
			tl?.kill();
			burger.setAttribute("aria-expanded", "true");
			gsap.set(opened, { autoAlpha: 0 });
			gsap.set([...items], { y: 20, autoAlpha: 0 });
			gsap.set(cta, { y: 20, autoAlpha: 0 });
			gsap.set(closeBtn, { y: 24, autoAlpha: 0 });
			backdrop.classList.add("on");
			bar.style.pointerEvents = "none";
			const w = openW();
			tl = gsap.timeline();
			tl.to(barKids, { autoAlpha: 0, duration: 0.25 });
			tl.to(H, { ...openGeom(), duration: 0.8, onUpdate: paint }, "-=0.1");
			tl.to(panel, { y: RISE, duration: 0.8 }, "<");
			tl.to(panel, { width: w, marginLeft: -w / 2, duration: 0.8 }, "<");
			tl.to(backdrop, { opacity: 1, duration: 0.8 }, "<");
			tl.to(opened, { autoAlpha: 1, duration: 0.25 }, "<+=0.2");
			tl.to([...items, cta], { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.04 }, "<");
			tl.to(closeBtn, { autoAlpha: 1, y: 0, duration: 0.5 }, "-=0.4");
		}

		function close() {
			if (!isOpen) return;
			isOpen = false;
			tl?.kill();
			burger.setAttribute("aria-expanded", "false");
			tl = gsap.timeline({
				onComplete: () => {
					backdrop.classList.remove("on");
					bar.style.pointerEvents = "";
				},
			});
			tl.to(closeBtn, { autoAlpha: 0, y: 24, duration: 0.35 }, 0);
			tl.to(H, { ...closedGeom(), duration: 0.7, onUpdate: paint }, 0);
			tl.to(panel, { y: 0, duration: 0.7 }, 0);
			tl.to(panel, { width: CLOSED_W, marginLeft: -CLOSED_W / 2, duration: 0.7 }, 0);
			tl.to(backdrop, { opacity: 0, duration: 0.7 }, 0);
			tl.to([cta, ...items].reverse(), { y: 12, autoAlpha: 0, duration: 0.3, stagger: 0.03 }, 0);
			tl.to(opened, { autoAlpha: 0, duration: 0.2 }, 0.1);
			tl.to(barKids, { autoAlpha: 1, duration: 0.4, stagger: 0.05 }, 0.45);
		}

		burger.addEventListener("click", open);
		closeBtn.addEventListener("click", close);
		backdrop.addEventListener("click", close);
		opened.addEventListener("click", (e) => { if (e.target.closest("a")) { e.preventDefault(); close(); } });
		window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

		// Close-button hover: a pale circle grows from the pointer and covers the button.
		const dot = closeBtn.querySelector(".dock-close-dot");
		const follow = (s) => {
			const a = closeBtn.getBoundingClientRect();
			const l = ((s.clientX - a.left) / a.width) * 100, c = ((s.clientY - a.top) / a.height) * 100;
			const f = Math.max(s.clientX - a.left, a.right - s.clientX), d = Math.max(s.clientY - a.top, a.bottom - s.clientY);
			const u = (Math.sqrt(f * f + d * d) * 2) / a.width * 100 + 15;
			dot.style.left = `${l.toFixed(1)}%`; dot.style.top = `${c.toFixed(1)}%`; dot.style.width = `${u.toFixed(1)}%`;
			dot.style.transform = s.type === "mouseenter" ? "translate(-50%, -50%) scale(1)" : "translate(-50%, -50%) scale(0)";
		};
		closeBtn.addEventListener("mouseenter", follow);
		closeBtn.addEventListener("mouseleave", follow);

		window.addEventListener("resize", () => { if (!isOpen) { Object.assign(H, closedGeom()); paint(); } });
	});

	// Show the open state once on the leaderboard phone so the panel is visible at a glance.
	const showcase = document.querySelectorAll(".dock-burger")[1];
	if (showcase && !matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(() => showcase.click(), 900);
})();
