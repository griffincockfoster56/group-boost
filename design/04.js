// 04 Outline split: Dropbox's scroll-linked letter fill. Each oversized line is split
// into letters; scroll progress through the screen fills them in order, and the
// fill itself eases with a 0.4s color transition.
(function () {
	function split(el) {
		const walk = (node) => {
			[...node.childNodes].forEach((n) => {
				if (n.nodeType === 3) {
					const frag = document.createDocumentFragment();
					[...n.textContent].forEach((c) => {
						const s = document.createElement("span");
						s.className = "ch";
						s.textContent = c;
						frag.appendChild(s);
					});
					n.replaceWith(frag);
				} else if (!n.dataset || n.dataset.since === undefined) walk(n);
			});
		};
		walk(el);
	}

	document.querySelectorAll(".phone").forEach((phone) => {
		const target = phone.querySelector(".body > .big, .scr-signin .hero");
		if (!target) return;
		const timer = target.querySelector("[data-since]");
		if (timer) {
			// Live timers keep ticking, so they fill as one unit in blue.
			timer.classList.add("ch", "blue");
		} else split(target);
		const letters = [...target.querySelectorAll(".ch")];
		const scroller = phone.querySelector(".body") || phone.querySelector(".scr");
		const update = () => {
			const range = 220;
			const p = Math.min(1, (scroller.scrollTop + 40) / range);
			const n = Math.max(1, Math.round(p * letters.length));
			letters.forEach((l, i) => l.classList.toggle("on", i < n));
		};
		scroller.addEventListener("scroll", update, { passive: true });
		// Sign-in has nothing to scroll, so its headline fills over time instead.
		if (phone.querySelector(".scr-signin")) {
			letters.forEach((l, i) => setTimeout(() => l.classList.add("on"), 500 + i * 45));
		} else update();
	});
})();
