/** A template re-mounts on every navigation, so the page fades up each time a route is entered. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
