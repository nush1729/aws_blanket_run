import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowLeft,
  Pause,
  Play,
  MapPin,
  CirclePlay,
} from "lucide-react";
const scenes = [
  {
    id: 6,
    place: "Winter blanket drive · Delhi",
    heading: "Keep the",
    accent: "warmth going.",
    text: "Ember connects volunteers, collection points and shelters so a donated blanket can reach someone before nightfall.",
    alt: "Three people wrapped in blankets beside a volunteer vehicle at night",
    file: "Winter blanket drive by pushti foundation.jpg",
  },
  {
    id: 2,
    place: "Outside AIIMS · New Delhi",
    heading: "A long wait",
    accent: "outside.",
    text: "Imagine waiting overnight near a hospital far from home. A shelter can flag outdoor exposure, update its count and see what’s on the way.",
    alt: "People queue outdoors on the AIIMS New Delhi campus",
    file: "All India Institute of Medical Science New Delhi during COVID-19 pandemic in Delhi IMG 20210316 092102.jpg",
  },
  {
    id: 0,
    place: "Street outreach · Delhi",
    heading: "One trip.",
    accent: "A new stop.",
    text: "A van sets out with 30 blankets. The first shelter now needs only 10. See how a volunteer can get the remaining 20 to another shelter.",
    alt: "Volunteers offer blankets to people sleeping outdoors in Delhi",
    file: "Blanket distribution in delhi by pushti foundaton.jpg",
  },
  {
    id: 8,
    place: "Community clothing drive · Delhi",
    heading: "Every handoff",
    accent: "counts.",
    text: "People give their time as well as supplies. Help teams see which requests are still open and which deliveries a shelter has confirmed.",
    alt: "Volunteers distribute clothing to families outdoors",
    file: "Donate Old Clothes in Delhi.jpg",
  },
];
export function Story() {
  const reduced = useReducedMotion();
  const [index, set] = useState(0),
    [paused, pause] = useState(false),
    [hidden, hide] = useState(document.hidden);
  const touch = useRef(0);
  const s = scenes[index];
  const playing = !paused && !reduced && !hidden;
  useEffect(() => {
    const check = () => hide(document.hidden);
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => set((i) => (i + 1) % scenes.length), 8000);
    return () => clearTimeout(id);
  }, [index, playing]);
  function change(n: number) {
    pause(true);
    set((n + scenes.length) % scenes.length);
  }
  return (
    <section
      className="story"
      aria-label="India winter relief stories"
      aria-roledescription="carousel"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 55) change(index + (dx < 0 ? 1 : -1));
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") change(index + 1);
        if (e.key === "ArrowLeft") change(index - 1);
      }}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) pause(true);
      }}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={s.id}
          src={"/stories/" + s.id + ".jpg"}
          alt={s.alt}
          fetchPriority="high"
          initial={{ opacity: 0, scale: reduced ? 1 : 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: reduced ? 0 : 0.6,
            scale: { duration: reduced ? 0 : 1.3 },
          }}
        />
      </AnimatePresence>
      <div className="wrap storyBody">
        <motion.div
          className="storyCopy"
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          aria-live={playing ? "off" : "polite"}
        >
          <div className="eyeline">
            <span /> India · Winter relief
          </div>
          <h1>
            {s.heading}
            <br />
            <em>
              {s.accent}
              <svg
                viewBox="0 0 340 15"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M3 12 Q151 -3 336 7"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  initial={{ pathLength: reduced ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: reduced ? 0 : 0.65, delay: 0.1 }}
                />
              </svg>
            </em>
          </h1>
          <p>{s.text}</p>
        </motion.div>
        <div className="actions">
          <Link className="btn shimmer" to="/sign-up">
            Volunteer <ArrowRight />
          </Link>
          <Link className="btn outline" to="/dashboards">
            <CirclePlay /> Open dashboards
          </Link>
        </div>
        <div className="slideRow">
          <div className="controls">
            <button
              aria-label="Previous story"
              onClick={() => change(index - 1)}
            >
              <ArrowLeft />
            </button>
            <button aria-label="Next story" onClick={() => change(index + 1)}>
              <ArrowRight />
            </button>
            {!reduced && (
              <button
                aria-label={playing ? "Pause stories" : "Play stories"}
                onClick={() => pause(!paused)}
              >
                {playing ? <Pause /> : <Play />}
              </button>
            )}
            <strong>0{index + 1}</strong>
            <div className="storyDots">
              {scenes.map((scene, i) => (
                <button
                  aria-label={"Show story " + (i + 1)}
                  aria-pressed={index === i}
                  key={scene.id}
                  onClick={() => change(i)}
                >
                  <span />
                </button>
              ))}
            </div>
            04
          </div>
          <Link className="location" to="/about#credits">
            <MapPin size={16} />
            {s.place}
          </Link>
        </div>
      </div>
    </section>
  );
}
export function About() {
  return (
    <div className="page wrap about">
      <div className="kicker">About Ember · Keep the warmth going.</div>
      <h2>
        Between a donation
        <br />
        and <em>a warm night.</em>
      </h2>
      <div className="grid2">
        <img src="/stories/0.jpg" alt={scenes[2].alt} />
        <div>
          <h3>Who still needs a blanket?</h3>
          <p>
            Someone waiting outside a hospital may need a blanket tonight. Ember
            helps a donation reach them while it can still make a difference.
          </p>
          <p>
            A team has collected 30 blankets. Two drivers each have room for 20.
            If both promise their full load, ten blankets are already missing
            before anyone sets off.
          </p>
          <p>
            Ember gives collection points, volunteers and shelters a shared
            record. A reservation holds stock. A pickup puts it in a volunteer’s
            care. A receipt tells the team it arrived.
          </p>
          <Link className="btn" to="/dashboards">
            Explore a shift <ArrowRight />
          </Link>
        </div>
      </div>
      <h3>When another donor arrives first</h3>
      <p>
        The request can change while the van is on the road. A volunteer can
        review a different stop while parked or arrange a return. The team can
        trace every change in Activity.
      </p>
      <Link className="btn outline" to="/demo">
        Try the 30-to-10 scenario <ArrowRight />
      </Link>
      <Link className="contactLink" to="/contact">
        Contact us <ArrowRight size={18} />
      </Link>
      <section id="credits">
        <h3>Photography and context</h3>
        <p>
          These independent photographs illustrate winter relief and public
          spaces in India. The people and organisations shown are not presented
          as participants or endorsers. Demo counts are illustrative.
          Coordinators can add public facility locations.
        </p>
        {scenes.map((s) => (
          <a
            className="row"
            key={s.id}
            href={
              "https://commons.wikimedia.org/wiki/File:" +
              encodeURIComponent(s.file.replaceAll(" ", "_"))
            }
          >
            {s.place} · {s.id === 2 ? "Sumita Roy Dutta" : "Pushti Foundation"}{" "}
            ↗
          </a>
        ))}
        <p>
          Images from Wikimedia Commons, resized for web and cropped to fit.
          Photos and their adaptations remain under{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">
            CC BY-SA 4.0
          </a>
          .
        </p>
      </section>
    </div>
  );
}
