import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAuthed, viewerName } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ShortcutHelp() {
  if (!(await isAuthed())) redirect("/login");
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`;
  const me = (await viewerName()) || "Your name";
  return (
    <main className="wrap prose">
      <a href="/" className="back">← Back to the cart</a>
      <h1 className="title-serif">Add to Our Cart from any shop</h1>
      <p>This puts an <b>Add to Our Cart</b> button in your iPhone Share sheet. Set it up once on each phone; it takes about two minutes.</p>
      <ol className="steps">
        <li>Open the <b>Shortcuts</b> app and tap <b>+</b> to make a new shortcut. Name it <b>Add to Our Cart</b>.</li>
        <li>Tap the <b>ⓘ</b> (details) button, turn on <b>Show in Share Sheet</b>, and set it to receive <b>URLs</b> and <b>Text</b>.</li>
        <li>Add the action <b>Get Contents of URL</b>. Set the URL to:<code>{origin}/api/add</code></li>
        <li>In that action, set Method to <b>POST</b> and Request Body to <b>Form</b>, then add three fields:
          <ul>
            <li><code>url</code> = the <b>Shortcut Input</b> variable</li>
            <li><code>key</code> = your household passcode</li>
            <li><code>who</code> = <code>{me}</code></li>
          </ul>
        </li>
        <li>Add the action <b>Show Notification</b> and set it to the <b>Contents of URL</b> variable.</li>
      </ol>
      <p>Now on any product page, tap <b>Share</b>, then <b>Add to Our Cart</b>. You&apos;ll see “Added to Our Cart” with the name and price, and it appears on both phones.</p>
      <p className="muted">Some shops block automated readers. Those pieces still get added with their link and name, and you can add a photo with Edit.</p>
    </main>
  );
}
