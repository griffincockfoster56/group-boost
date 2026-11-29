// Shared content for every Group Boost variation. Each view sets window.GB_OPTS
// before loading this file; the view's own stylesheet and script do the rest.
(function () {
	const opts = Object.assign({ chrome: "tabs", giant: false, outline: false }, window.GB_OPTS || {});

	const ICONS = {
		x: '<svg viewBox="0 0 24 24" class="i i-fill"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
		arrow: '<svg viewBox="0 0 24 24" class="i"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
		back: '<svg viewBox="0 0 24 24" class="i"><path d="M15 6l-6 6 6 6"/></svg>',
		heart: '<svg viewBox="0 0 24 24" class="i"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
		repost: '<svg viewBox="0 0 24 24" class="i"><path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5M17 7v5M7 17v-5"/></svg>',
		reply: '<svg viewBox="0 0 24 24" class="i"><path d="M5 5h14v10H10l-4 4v-4H5z"/></svg>',
		quote: '<svg viewBox="0 0 24 24" class="i"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 10h8M8 14h5"/></svg>',
		bell: '<svg viewBox="0 0 24 24" class="i"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z"/><path d="M10 20.5h4"/></svg>',
		refresh: '<svg viewBox="0 0 24 24" class="i"><path d="M19 12a7 7 0 1 1-2-4.9"/><path d="M19 4v4h-4"/></svg>',
		copy: '<svg viewBox="0 0 24 24" class="i"><rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>',
		check: '<svg viewBox="0 0 24 24" class="i"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
		menu: '<svg viewBox="0 0 24 24" class="i"><path d="M4 8h16M4 16h16"/></svg>',
		close: '<svg viewBox="0 0 24 24" class="i"><path d="M6 6l12 12M18 6 6 18"/></svg>',
		chevron: '<svg viewBox="0 0 24 24" class="i"><path d="M7 10l5 5 5-5"/></svg>',
		feed: '<svg viewBox="0 0 24 24" class="i"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
		board: '<svg viewBox="0 0 24 24" class="i"><path d="M6 20V11M12 20V5M18 20v-6"/></svg>',
		group: '<svg viewBox="0 0 24 24" class="i"><circle cx="9" cy="9" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17 14.2a5 5 0 0 1 3.5 4.8"/></svg>',
		lock: '<svg viewBox="0 0 24 24" class="i"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
		bolt: '<svg viewBox="0 0 24 24" class="i"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/></svg>',
	};

	// Pill with a circular badge that holds two copies of its icon (icon conveyor).
	function pill(label, icon, kind) {
		return `<a href="#" class="pill pill-${kind || "dark"}" onclick="return false"><span class="pill-label">${label}</span><span class="pill-badge"><span class="ic ic-a">${ICONS[icon]}</span><span class="ic ic-b" aria-hidden="true">${ICONS[icon]}</span></span></a>`;
	}

	const M = {
		maya: ["Maya Chen", "mayachen", "MC"],
		devin: ["Devin Okafor", "devinships", "DO"],
		priya: ["Priya Kapoor", "priyakapoor", "PK"],
		tomas: ["Tomás Reyes", "tomasreyes", "TR"],
		lena: ["Lena Hoffmann", "lenahoff", "LH"],
		sam: ["Sam Whitfield", "samwhit", "SW"],
		jordan: ["Jordan Blake", "jblake", "JB"],
		noor: ["Noor Haddad", "noorhaddad", "NH"],
		you: ["Alex Morgan", "alexmorgan", "AM"],
	};
	const av = (k, extra) => `<span class="av${extra ? " " + extra : ""}">${M[k][2]}</span>`;

	const statusBar = `<div class="status"><span>9:41</span><span class="status-r"><i></i><i></i><i></i></span></div>`;

	function header(title, left, right) {
		return `<header class="hd">${left ? `<button class="ibtn">${ICONS[left]}</button>` : "<span></span>"}<h2 class="hd-title">${title}</h2>${right ? `<button class="ibtn">${ICONS[right]}</button>` : "<span></span>"}</header>`;
	}

	function chrome(active) {
		if (opts.chrome === "rail") {
			return `<aside class="rail"><span class="rail-label">${active}</span><button class="rail-menu" aria-label="Menu">${ICONS.menu}</button><span class="rail-foot">Founders Boost</span></aside>`;
		}
		if (opts.chrome === "dock") {
			return `<div class="dock-backdrop"></div>
			<div class="dock">
				<div class="dock-panel">
					<nav class="dock-open">
						<span class="dock-logo">${ICONS.bolt}</span>
						<div class="dock-links"><a href="#">Feed</a><a href="#">Leaderboard</a><a href="#">Activity</a><a href="#">Group settings</a></div>
						<div class="dock-extras"><a href="#">Switch group</a><a href="#">Invite members</a><a href="#">Notifications</a><a href="#">Sign out</a></div>
						<a href="#" class="dock-cta">Open X</a>
					</nav>
					<div class="dock-bar">
						<button class="dock-burger" aria-label="Open menu" aria-expanded="false">${ICONS.menu}</button>
						<span class="dock-mid">${active}</span>
						<a href="#" class="dock-boost">Boost</a>
					</div>
				</div>
				<button class="dock-close" aria-label="Close menu"><span class="dock-close-in"><span class="dock-close-dot"></span><span class="dock-close-ic">${ICONS.close}</span></span></button>
			</div>`;
		}
		const tab = (k, icon, label) => `<a href="#" class="tab${active === label ? " on" : ""}">${ICONS[icon]}<span>${label}</span></a>`;
		return `<nav class="tabs">${tab("feed", "feed", "Feed")}${tab("board", "board", "Leaderboard")}${tab("group", "group", "Group")}</nav>`;
	}

	function big(text, cls) {
		return `<div class="big ${cls || ""}"${opts.outline ? ` data-fill` : ""}>${text}</div>`;
	}

	// ---- Screens -------------------------------------------------------
	const signin = `
		<section class="scr scr-signin">
			${opts.giant ? `<div class="giant" aria-hidden="true">boost</div>` : ""}
			<div class="brand"><span class="mark">${ICONS.bolt}</span><span>Group Boost</span></div>
			<div class="signin-body">
				<h1 class="hero">Boost each other, the minute it posts.</h1>
				<p class="lede">Get a ping when anyone in your group posts on X. Like, reply, repost. Your group sees who showed up and how fast.</p>
				<div class="actions">${pill("Continue with X", "x", "dark")}</div>
				<p class="fine">Group Boost reads your posts and who engaged with them. It never posts, likes or replies for you.</p>
			</div>
		</section>`;

	const join = `
		<section class="scr scr-join">
			${header("Join a group", "back")}
			<div class="body">
				${big("7K2QM9", "big-code")}
				<h1 class="title">Enter your invite code</h1>
				<div class="code">${"7K2QM9".split("").map((c) => `<span>${c}</span>`).join("")}</div>
				<div class="card group-card">
					<div class="gc-top"><span class="gc-mark">FB</span><div><div class="gc-name">Founders Boost</div><div class="sub">9 members · admin @mayachen</div></div></div>
					<div class="stack">${["maya", "devin", "priya", "tomas", "lena", "sam"].map((k) => av(k)).join("")}<span class="av av-more">+3</span></div>
					<p class="sub gc-note">X API usage is paid by this group's admin. You sign in with X once to join.</p>
				</div>
				<div class="actions">${pill("Join Founders Boost", "arrow", "blue")}</div>
				<a href="#" class="textlink">Paste an invite link instead</a>
			</div>
		</section>`;

	function post({ who, ago, text, done, total, state, live }) {
		const dots = Array.from({ length: total }, (_, i) => `<i class="${i < done ? "on" : ""}"></i>`).join("");
		const action = state === "todo"
			? `<div class="post-act">${pill("Boost", "arrow", "blue")}<span class="live"><b class="live-dot"></b><span data-since="${live}">0:00</span> since posted</span></div>`
			: `<div class="post-act post-done">${ICONS.check}<span>${state}</span></div>`;
		return `<article class="post${state === "todo" ? " post-todo" : ""}">
			<div class="post-hd">${av(who)}<div class="post-who"><b>${M[who][0]}</b><span class="sub">@${M[who][1]} · ${ago}</span></div></div>
			<p class="post-text">${text}</p>
			<div class="meter"><span class="dots">${dots}</span><span class="sub">${done} of ${total} boosted</span></div>
			${action}
		</article>`;
	}

	const feed = `
		<section class="scr scr-feed">
			<header class="hd hd-feed"><button class="switch"><span>Founders Boost</span>${ICONS.chevron}</button><button class="ibtn">${ICONS.bell}</button></header>
			<div class="body">
				${big("1 waiting", "big-feed")}
				<p class="feed-sum">One post is waiting on you. Your streak is 23 boosts.</p>
				${post({ who: "maya", ago: "2m", text: "We just crossed 10,000 paying teams. Two years ago it was me, a laptop and a spreadsheet of 40 cold emails.", done: 6, total: 8, state: "todo", live: 134 })}
				${post({ who: "devin", ago: "14m", text: "Hiring our first designer in Brooklyn. Small team, real equity, shipping every week. DMs are open.", done: 7, total: 8, state: "You liked and replied in 1m 42s" })}
				${post({ who: "priya", ago: "1h", text: "What I learned running three pricing experiments in 30 days. A thread.", done: 8, total: 8, state: "You reposted in 48s" })}
			</div>
			${chrome("Feed")}
		</section>`;

	const engaged = [
		["devin", ["heart"], "0:38"],
		["priya", ["heart", "repost"], "1:05"],
		["tomas", ["heart", "repost"], "1:12"],
		["lena", ["heart", "reply"], "2:40"],
		["sam", ["quote"], "3:55"],
	];
	const detail = `
		<section class="scr scr-post">
			${header("Post activity", "back", "x")}
			<div class="body">
				<div class="quote-post">${av("maya")}<div><b>Maya Chen</b> <span class="sub">@mayachen</span><p>We just crossed 10,000 paying teams. Two years ago it was me, a laptop and a spreadsheet of 40 cold emails.</p></div></div>
				${big('<span data-since="252">4:12</span>', "big-timer")}
				<div class="stats">
					<div><b>5</b><span>${ICONS.heart}Likes</span></div>
					<div><b>2</b><span>${ICONS.repost}Reposts</span></div>
					<div><b>1</b><span>${ICONS.reply}Replies</span></div>
					<div><b>1</b><span>${ICONS.quote}Quotes</span></div>
				</div>
				<h3 class="sec">Engaged <span class="sub">5 of 8</span></h3>
				<ul class="rows">${engaged.map(([k, acts, t]) => `<li>${av(k)}<span class="row-name">${M[k][0]}</span><span class="acts">${acts.map((a) => ICONS[a]).join("")}</span><span class="row-time">${t}</span></li>`).join("")}</ul>
				<h3 class="sec">Not yet <span class="sub">3</span></h3>
				<ul class="rows rows-wait">${["jordan", "noor", "you"].map((k) => `<li>${av(k, "av-dim")}<span class="row-name">${k === "you" ? "You" : M[k][0]}</span><span class="row-time">Waiting</span></li>`).join("")}</ul>
			</div>
		</section>`;

	const board = [
		["priya", 1284, 97, "1m 08s"],
		["devin", 1190, 94, "1m 31s"],
		["maya", 1042, 91, "2m 04s"],
		["you", 968, 88, "2m 40s"],
		["tomas", 911, 85, "3m 12s"],
		["lena", 774, 79, "4m 50s"],
		["sam", 640, 70, "6m 22s"],
		["jordan", 402, 52, "11m 05s"],
		["noor", 288, 41, "18m 30s"],
	];
	const leaderboard = `
		<section class="scr scr-board">
			${header("Leaderboard")}
			<div class="body">
				<div class="seg"><button>7 days</button><button class="on">30 days</button><button>All time</button></div>
				${big("968", "big-score")}
				<div class="you-card"><div><span class="sub">Your rank</span><b>4th</b></div><div><span class="sub">Showed up</span><b>88%</b></div><div><span class="sub">Median time</span><b>2m 40s</b></div></div>
				<div class="table-hd"><span>Member</span><span>Score</span><span>Showed up</span><span>Median</span></div>
				<ol class="table">${board.map(([k, s, p, t], i) => `<li class="${k === "you" ? "me" : ""}"><span class="rank">${i + 1}</span>${av(k)}<span class="row-name">${k === "you" ? "You" : M[k][0]}</span><span class="num">${s.toLocaleString("en-US")}</span><span class="num">${p}%</span><span class="num">${t}</span></li>`).join("")}</ol>
			</div>
			${chrome("Leaderboard")}
		</section>`;

	const settings = `
		<section class="scr scr-settings">
			${header("Group settings", "back")}
			<div class="body">
				<h3 class="sec">X API <span class="ok">${ICONS.check}Verified 2h ago</span></h3>
				<p class="sub sec-note">Your group's own X developer app. Usage is billed to that account, never to Group Boost.</p>
				<label class="field"><span>Client ID</span><code>Vm9yZ2Rw••••••••Q2Fk</code></label>
				<label class="field"><span>Client secret</span><code>••••••••••••••••••••</code></label>
				<label class="field"><span>Bearer token</span><code>AAAA••••••••••••••••</code></label>
				<h3 class="sec">Check for new posts</h3>
				<div class="seg seg-poll"><button>5s</button><button class="on">10s</button><button>30s</button><button>60s</button></div>
				<p class="sub sec-note">About 8,640 checks a day for 9 members, plus engagement checks on new posts.</p>
				<h3 class="sec">Invite</h3>
				<div class="invite"><code>7K2Q-M9</code><button class="ibtn">${ICONS.refresh}</button><button class="ibtn">${ICONS.copy}</button></div>
				<p class="sub sec-note">groupboost.app/j/7K2QM9</p>
				<h3 class="sec">Members <span class="sub">9</span></h3>
				<ul class="rows">${["maya", "devin", "priya", "tomas"].map((k) => `<li>${av(k)}<span class="row-name">${M[k][0]}</span><span class="row-time">${k === "maya" ? "Admin" : "Remove"}</span></li>`).join("")}</ul>
			</div>
			${chrome("Group")}
		</section>`;

	const screens = [
		["Sign in with X", signin],
		["Join by code", join],
		["Feed", feed],
		["Post activity", detail],
		["Leaderboard", leaderboard],
		["Group settings", settings],
	];

	const stage = document.querySelector("#stage");
	stage.innerHTML = screens
		.map(([label, html]) => `<figure class="device"><div class="phone">${statusBar}${html}</div><figcaption>${label}</figcaption></figure>`)
		.join("");

	// Live timers: seconds since the post went up, ticking.
	const t0 = Date.now();
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
	function tick() {
		const dt = Math.floor((Date.now() - t0) / 1000);
		document.querySelectorAll("[data-since]").forEach((el) => (el.textContent = fmt(Number(el.dataset.since) + dt)));
	}
	tick();
	setInterval(tick, 1000);
})();
