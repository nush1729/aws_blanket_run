import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import "./delhi.css";
import {
  ArrowDown,
  ArrowRight,
  HandHeart,
  HouseHeart,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import cold from "./data/coldmodel.json";
import { openRuns, requested } from "./data/sample";
const photo = {
  alt: "Volunteers distribute clothing to families outdoors",
  file: "Donate Old Clothes in Delhi.jpg",
};
const embers = [
  [8, 0, 7],
  [18, 2.2, 9],
  [27, 4.1, 8],
  [39, 1.1, 10],
  [52, 3.3, 7],
  [63, 5.2, 9],
  [74, 0.7, 8],
  [85, 2.9, 10],
  [93, 4.6, 7],
] as const;
export function Story() {
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end start"],
  });
  const lift = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -70]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, reduced ? 1 : 0.2]);
  const word = (text: string, i: number, accent = false) => (
    <span className="heroMask">
      <motion.span
        className={accent ? "heroWord accent" : "heroWord"}
        initial={reduced ? false : { y: "110%", rotate: 4 }}
        animate={{ y: 0, rotate: 0 }}
        transition={{
          duration: 0.7,
          delay: 0.1 + i * 0.12,
          ease: [0.2, 0.8, 0.2, 1],
        }}
      >
        {text}
      </motion.span>
    </span>
  );
  return (
    <section ref={section} className="hero wrap" aria-labelledby="heroH">
      {!reduced && (
        <div className="embers" aria-hidden="true">
          {embers.map(([left, delay, size]) => (
            <i
              key={left}
              style={{
                left: left + "%",
                animationDelay: delay + "s",
                width: size,
                height: size,
              }}
            />
          ))}
        </div>
      )}
      <motion.div className="heroCopy" style={{ opacity: fade }}>
        <motion.div
          className="kicker"
          initial={reduced ? false : { opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          India · Winter relief
        </motion.div>
        <h1 id="heroH">
          {word("Keep", 0)} {word("the", 1)}
          <br />
          {word("warmth", 2, true)} {word("going.", 3, true)}
        </h1>
        <motion.p
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7 }}
        >
          Ember connects volunteers, collection points and shelters so a donated
          blanket can reach someone before nightfall.
        </motion.p>
        <motion.div
          className="actions"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.85 }}
        >
          <Link className="btn shimmer" to="/donate">
            Donate blankets <ArrowRight />
          </Link>
          <Link className="btn outline" to="/sign-up">
            Volunteer
          </Link>
        </motion.div>
        <motion.div
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.1 }}
        >
          <Link className="liveChip" to="/#next-run">
            <span className="pulse" aria-hidden="true" />
            Tonight in Delhi · {cold.forecastMinC.toFixed(0)}°C · {requested}{" "}
            blankets requested · {openRuns} runs open
            <ArrowRight size={16} />
          </Link>
        </motion.div>
      </motion.div>
      <motion.div
        className="heroStage"
        style={{ y: lift }}
        initial={reduced ? false : { opacity: 0, scale: 0.92, rotate: -2 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.9, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            "--tx",
            ((e.clientX - box.x) / box.width - 0.5) * 10 + "deg",
          );
          e.currentTarget.style.setProperty(
            "--ty",
            ((e.clientY - box.y) / box.height - 0.5) * -8 + "deg",
          );
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.setProperty("--tx", "0deg");
          e.currentTarget.style.setProperty("--ty", "0deg");
        }}
      >
        <div className="heroGlow" aria-hidden="true" />
        <img
          className="heroArt"
          src="/hero.webp"
          width={1340}
          height={1188}
          alt="Folded winter blankets beside a delivery van on a road to a village"
        />
      </motion.div>
      <button
        type="button"
        className="heroCue"
        aria-label="Scroll to tonight in Delhi"
        onClick={() =>
          document
            .getElementById("tonightH")
            ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" })
        }
      >
        <ArrowDown size={18} />
      </button>
    </section>
  );
}
export function About() {
  return (
    <div className="page wrap about">
      <div className="kicker">About Ember</div>
      <h1 className="aboutTitle">
        Between a donation
        <br />
        and <em>a warm night.</em>
      </h1>
      <p className="aboutLead">
        Every winter, people across India sleep outdoors on pavements, outside
        hospitals, at bus terminals and under flyovers. Ember exists so that
        none of them wait through a cold night while a blanket sits in a store
        room a few kilometres away.
      </p>
      <div className="grid2">
        <figure className="aboutPhoto">
          <img src="/stories/8.jpg" alt={photo.alt} />
          <figcaption>
            <a
              href={
                "https://commons.wikimedia.org/wiki/File:" +
                encodeURIComponent(photo.file.replaceAll(" ", "_"))
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Photo: Pushti Foundation · CC BY-SA 4.0
            </a>
          </figcaption>
        </figure>
        <div>
          <h2>Our goal</h2>
          <p>
            Get every donated blanket to someone who needs it, the same night it
            is given.
          </p>
          <p>
            People are generous in winter. The difficulty is not kindness. It is
            coordination: who has blankets, who needs them, who is driving and
            whether they arrived. Ember gives collection points, volunteers and
            shelters one shared record, so that kindness becomes warmth.
          </p>
          <div className="actions">
            <Link className="btn" to="/donate">
              Donate blankets <ArrowRight />
            </Link>
            <Link to="/sign-up">Volunteer →</Link>
          </div>
        </div>
      </div>

      <h2 className="aboutH">Why it is needed</h2>
      <p>
        Relief work runs on goodwill and phone calls. In the cold months that is
        where blankets get lost.
      </p>
      <div className="aboutPairs">
        {[
          [
            "Two drivers promise the same blankets.",
            "A reservation holds stock for one volunteer, so a load is never promised twice.",
          ],
          [
            "A shelter’s need changes while the van is on the road.",
            "The volunteer can review another stop or arrange a return. Nothing is left unaccounted for.",
          ],
          [
            "Donors never learn whether their blanket arrived.",
            "Staff confirm every handoff with a receipt, from the collection point to the shelter.",
          ],
          [
            "Counts drift between the shelf and the register.",
            "A recount freezes the stock and the coordinator approves the correction. The record stays honest.",
          ],
        ].map(([problem, answer]) => (
          <div className="pair" key={problem}>
            <p className="problem">{problem}</p>
            <p>{answer}</p>
          </div>
        ))}
      </div>

      <h2 className="aboutH">Who Ember is for</h2>
      <div className="audience">
        {(
          [
            [
              HandHeart,
              "Donors",
              "Pledge blankets or warm clothes and see where they are needed.",
              "/donate",
              "Donate",
            ],
            [
              Truck,
              "Volunteers",
              "Choose a run that fits your vehicle and time. Staff confirm each handoff.",
              "/sign-up",
              "Sign up",
            ],
            [
              HouseHeart,
              "Shelters and collection points",
              "Share what you hold and what you need. Keep a clear record of what arrives.",
              "/sign-up",
              "Join your team",
            ],
            [
              PackageCheck,
              "NGOs and neighbourhood groups",
              "Ask whether a run can reach your area, or offer blankets, a vehicle or volunteers.",
              "/contact",
              "Get in touch",
            ],
          ] as const
        ).map(([Icon, title, text, to, action]) => (
          <article className="panel" key={title}>
            <Icon size={26} />
            <h3>{title}</h3>
            <p>{text}</p>
            <Link to={to}>{action} →</Link>
          </article>
        ))}
      </div>

      <h2 className="aboutH">What we hold ourselves to</h2>
      <ul className="promise">
        <li>
          <ShieldCheck size={22} />
          <span>
            <b>Dignity first.</b> Ember records blankets and public places. It
            does not track the people who receive them, or keep their addresses.
          </span>
        </li>
        <li>
          <ShieldCheck size={22} />
          <span>
            <b>Every blanket accounted for.</b> Each one is reserved, carried
            and received on the record, or returned.
          </span>
        </li>
        <li>
          <ShieldCheck size={22} />
          <span>
            <b>Built for India.</b> Delhi’s localities and routes come first,
            and the same approach can serve any city that gets cold.
          </span>
        </li>
      </ul>
      <div className="aboutEnd">
        <h2>Warmth is a team effort.</h2>
        <p>
          Whether you give a blanket, a weekend evening or a shelter’s time,
          there is a place for you on a run.
        </p>
        <div className="actions">
          <Link className="btn" to="/donate">
            Donate blankets <ArrowRight />
          </Link>
          <Link className="btn outline" to="/contact">
            Contact us <ArrowRight />
          </Link>
        </div>
      </div>
    </div>
  );
}
