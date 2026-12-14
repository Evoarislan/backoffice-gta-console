import { CHANNEL_TIERS, SEQUENCE, TRADE_PLAYBOOKS } from '@/lib/channels/strategy';
import styles from './channels.module.css';

export function ChannelTierList() {
  return (
    <section className="card" aria-labelledby="channel-tiers-title">
      <h2 className="card-title" id="channel-tiers-title">Channel tier list</h2>
      <p className="card-sub">
        Ranked by how trades customers actually respond. Text gets attention, voice gets
        resolution, email keeps the record, WhatsApp only with opt-in.
      </p>
      <div className={styles.tiers}>
        {CHANNEL_TIERS.map((entry) => (
          <div key={entry.id} className={styles.tierRow}>
            <span className={`${styles.badge} ${styles[`badge${entry.tier}`]}`}>{entry.tier}</span>
            <div className={styles.tierMain}>
              <div className={styles.tierHead}>
                <strong>{entry.label}</strong>
                <span>{entry.openLabel}</span>
                <span>{entry.responseLabel}</span>
              </div>
              <div className={styles.bar} aria-hidden="true">
                <span className={`${styles.fill} ${styles[`fill${entry.tier}`]}`} style={{ width: `${entry.score}%` }} />
              </div>
              <p className={styles.tierText}><strong>Best for:</strong> {entry.bestFor}. {entry.role}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ChannelSequence() {
  return (
    <section className="card" aria-labelledby="channel-sequence-title">
      <h2 className="card-title" id="channel-sequence-title">The sequence</h2>
      <p className="card-sub">Multi-channel beats single channel by 25 to 40%. Owner approves every step.</p>
      <ol className={styles.sequence}>
        {SEQUENCE.map((step) => (
          <li key={step.step} className={styles.step}>
            <span className={styles.stepWhen}>{step.step}</span>
            <strong>{step.channel}</strong>
            <p>{step.detail}</p>
          </li>
        ))}
      </ol>
      <div className={styles.playbooks}>
        {TRADE_PLAYBOOKS.map((play) => (
          <article key={play.trade} className={styles.play}>
            <h3>{play.trade}</h3>
            <p className={styles.lead}>{play.lead}</p>
            <p>{play.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
