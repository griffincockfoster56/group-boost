// 01 Rail and grid: Dropbox-style opening. Grid lines scale in with staggered
// 400–800ms delays, then content loads in with +160 + i*80ms steps.
(function () {
	const phones = [...document.querySelectorAll(".phone")];
	phones.forEach((phone) => {
		const scr = phone.querySelector(".scr");
		if (!scr.querySelector(".rail")) {
			const label = phone.parentElement.querySelector("figcaption").textContent;
			scr.insertAdjacentHTML("beforeend", `<aside class="rail"><span class="rail-label">${label}</span><button class="rail-menu" aria-label="Menu"><svg viewBox="0 0 24 24" class="i"><path d="M4 8h16M4 16h16"/></svg></button><span class="rail-foot">Group Boost</span></aside>`);
		}
		const lines = [
			["v", "left: 64px"],
			["v", "right: 20px"],
			["h", "top: 100px", "accent"],
			["h", "bottom: 64px"],
		];
		lines.forEach(([dir, pos, extra], i) => {
			const el = document.createElement("span");
			el.className = `grid-line ${dir} ${extra || ""}`;
			el.style.cssText = pos + `; transition-delay: ${400 + i * 130}ms`;
			phone.appendChild(el);
		});
		const items = phone.querySelectorAll(".body > *, .signin-body > *, .brand, .hd");
		items.forEach((el, i) => {
			el.classList.add("load-in");
			el.style.transitionDelay = `${560 + 160 + i * 80}ms`;
		});
	});
	requestAnimationFrame(() => requestAnimationFrame(() => phones.forEach((p) => p.classList.add("in"))));
})();
