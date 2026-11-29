export default function Home() {
  return (
    <main>
      <div className="brand"><span className="mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="#1da1f2"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></svg></span>Group Boost</div>
      <h1>Your group posts. You show up first.</h1>
      <p>
        An open-source app for boost groups on X. Get a push the moment someone in your group posts, and see who
        showed up, how fast, and how often.
      </p>
      <p>Each group brings its own X API key, so the group pays for its own usage and nobody else sees its data.</p>
      <div className="row">
        <a className="pill ghost" href="https://github.com/griffincockfoster56/group-boost">
          Source on GitHub
          <span className="badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17 17 7M8 7h9v9" /></svg>
          </span>
        </a>
      </div>
    </main>
  );
}
