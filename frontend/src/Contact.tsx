import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  HandHeart,
  Warehouse,
  LifeBuoy,
  ArrowUpRight,
  Copy,
  Check,
  Mail,
  ArrowRight,
} from "lucide-react";

const inbox = "hello@blanketrun.example";
const topics = [
  {
    title: "Volunteer",
    detail: "Join a shift or ask about pickups",
    hint: "Which area and days work for you?",
    icon: HandHeart,
  },
  {
    title: "Partner with us",
    detail: "Collection points, shelters and drives",
    hint: "What could your organisation offer or use?",
    icon: Warehouse,
  },
  {
    title: "App support",
    detail: "Get help with your account or a route",
    hint: "Which step did you try, and what happened?",
    icon: LifeBuoy,
  },
];
export default function Contact() {
  const [choice, choose] = useState(0),
    [name, setName] = useState(""),
    [message, write] = useState(""),
    [status, notify] = useState("");
  const reduced = useReducedMotion();
  const topic = topics[choice];
  const fallback = useRef<HTMLTextAreaElement>(null);
  const body = message.trim() + (name.trim() ? "\n\n" + name.trim() : "");
  const subject = "Blanket Run · " + topic.title;
  const draft = "To: " + inbox + "\nSubject: " + subject + "\n\n" + body;
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      notify("Draft copied. Nothing was sent.");
    } catch {
      notify("Select and copy the draft below.");
      requestAnimationFrame(() => fallback.current?.select());
    }
  }
  return (
    <section className="contactPage">
      <div className="wrap letterGrid">
        <div>
          <div className="kicker">Contact us</div>
          <h1>
            Let’s <em>talk.</em>
          </h1>
          <p>
            Want to lend a hand or start a winter drive? Choose a topic to draft
            a message.
          </p>
          <div role="group" aria-label="Message topic" className="topics">
            {topics.map(({ title, detail, icon: Icon }, i) => (
              <motion.button
                key={title}
                type="button"
                aria-pressed={choice === i}
                onClick={() => {
                  choose(i);
                  notify("");
                }}
                whileHover={reduced ? {} : { x: 4 }}
                whileTap={reduced ? {} : { scale: 0.98 }}
              >
                {choice === i && (
                  <motion.span
                    layoutId="topicBackground"
                    className="topicSelected"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                  />
                )}
                <span className="topicIcon">
                  <Icon />
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
                {choice === i ? <Check size={19} /> : <ArrowRight size={18} />}
              </motion.button>
            ))}
          </div>
        </div>
        <motion.form
          className="letter panel"
          initial={reduced ? false : { opacity: 0, y: 15, rotate: 1 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!message.trim()) return;
            notify("Draft prepared. No email has been sent.");
            window.location.href =
              "mailto:" +
              inbox +
              "?subject=" +
              encodeURIComponent(subject) +
              "&body=" +
              encodeURIComponent(body);
          }}
        >
          <div className="letterHead">
            <div>
              <div className="kicker">Demo inbox</div>
              <strong>{inbox}</strong>
            </div>
            <motion.div
              className="stamp"
              whileHover={reduced ? {} : { rotate: 0, scale: 1.09 }}
              style={{ rotate: 9 }}
            >
              <img src="/logo.svg" alt="" />
            </motion.div>
          </div>
          <label>
            Your name <small>(optional)</small>
            <input
              autoComplete="given-name"
              value={name}
              maxLength={60}
              onChange={(e) => {
                setName(e.target.value);
                notify("");
              }}
              placeholder="First name"
            />
          </label>
          <label>
            Message <small>{message.length}/600</small>
            <textarea
              placeholder={topic.hint}
              required
              maxLength={600}
              rows={5}
              value={message}
              onChange={(e) => {
                write(e.target.value);
                notify("");
              }}
            />
          </label>
          <p className="fine">
            This demo address doesn’t receive mail. Keep personal details and
            private shelter locations out of your draft.
          </p>
          <div className="actions">
            <button className="btn" disabled={!message.trim()}>
              <Mail size={18} />
              Open email app
            </button>
            <button
              type="button"
              className="copyDraft"
              disabled={!message.trim()}
              onClick={copy}
            >
              {status.startsWith("Draft copied") ? <Check /> : <Copy />}Copy
              draft
            </button>
          </div>
          <p role="status">{status}</p>
          {status.startsWith("Select") && (
            <textarea
              aria-label="Your draft"
              ref={fallback}
              readOnly
              value={draft}
            />
          )}
        </motion.form>
      </div>
      <div className="wrap quickHelp">
        <HandHeart />
        <p>
          Already on a run? Report a missed pickup or delivery in{" "}
          <Link to="/run">
            My run <ArrowUpRight size={16} />
          </Link>{" "}
          so your coordinator can see it.
        </p>
      </div>
    </section>
  );
}
