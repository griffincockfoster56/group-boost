// 02 Pale pills: the SOHub section reveal (y: 3rem, opacity 0, stagger 0.1)
// played once on load instead of scrubbed by scroll, since each screen is a fixed phone.
(function () {
	document.querySelectorAll(".phone").forEach((phone, n) => {
		const items = phone.querySelectorAll(".giant, .brand, .signin-body > *, .hd, .body > *, .tabs");
		gsap.from(items, { y: "3rem", opacity: 0, duration: 0.9, stagger: 0.1, ease: "power3.out", delay: 0.15 + n * 0.06 });
	});
})();
