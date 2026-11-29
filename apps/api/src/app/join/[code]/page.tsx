import { findGroupByInvite, getDb } from "@group-boost/core";

export default async function Join({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const group = await findGroupByInvite(await getDb(), code).then((g) => g.public).catch(() => null);
  if (!group) {
    return (
      <main>
        <h1>Invite not found.</h1>
        <p>The code may have been rotated. Ask your group admin for a new link.</p>
      </main>
    );
  }
  return (
    <main>
      <div className="brand"><span className="mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="#1da1f2"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></svg></span>Group Boost</div>
      <h1>{group.name}</h1>
      <p>
        {group.memberCount} {group.memberCount === 1 ? "member" : "members"}. Join with code
      </p>
      <code>{group.inviteCode}</code>
      <div className="row">
        {process.env.APP_WEB_URL ? (
          <a className="pill primary" href={`${process.env.APP_WEB_URL}/join/${group.inviteCode}`}>
            Open the app
            <span className="badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
          </a>
        ) : null}
        <a className="pill ghost" href={`groupboost://join/${group.inviteCode}`}>
          Open in Group Boost
          <span className="badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </a>
      </div>
    </main>
  );
}
