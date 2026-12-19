import { useEffect, useRef, useState } from 'react';
import { COMPETENCES, parId } from '../shared/competences.js';
import { coursDe, exerciceDe } from '../shared/contenu.js';
import { chercher, suite } from '../shared/agent.js';

const graine = () => crypto.getRandomValues(new Uint32Array(1))[0];
let compteur = 0;
const msg = (de, contenu) => ({ id: ++compteur, de, ...contenu });

export default function Agent({ prenom, historique, enregistrer, contenu }) {
  const [messages, setMessages] = useState(() => [
    msg('agent', { texte: `Salut ${prenom} ! Je suis ton agent Edu+. Choisis la notion que tu veux travailler, ou écris-moi ta question. Je réponds uniquement à partir du cours (celui de ton enseignant s’il en a ajouté un, sinon le cours de référence), sans rien inventer.` }),
    msg('agent', { notions: true }),
  ]);
  const serie = useRef({ competence: null, justes: 0, fautes: 0 });
  const bas = useRef(null);
  useEffect(() => {
    bas.current?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [messages]);

  const ajouter = (...nouveaux) => setMessages((m) => [...m, ...nouveaux]);

  function choisir(id) {
    const c = coursDe(id, contenu);
    serie.current = { competence: id, justes: 0, fautes: 0 };
    ajouter(
      msg('moi', { texte: parId[id].titre }),
      msg('agent', { cours: id, regle: c.regle, exemple: c.exemple }),
      msg('agent', { texte: 'À toi d’essayer :' }),
      msg('agent', { exercice: exerciceDe(id, graine(), contenu) }),
    );
  }

  async function repondre(m, choix) {
    setMessages((liste) => liste.map((x) => (x.id === m.id ? { ...x, choisi: choix } : x)));
    const r = await enregistrer(m.exercice.competence, choix.juste);
    const s = serie.current;
    s.justes = choix.juste ? s.justes + 1 : 0;
    s.fautes = choix.juste ? 0 : s.fautes + 1;
    const conseil = suite([...historique, r], m.exercice.competence, s);
    ajouter(
      msg('agent', { texte: `${choix.juste ? 'Bonne réponse. ' : (choix.erreur ? `${choix.erreur} ` : '')}${m.exercice.explication}` }),
      msg('agent', { actions: true, competence: m.exercice.competence, conseil }),
    );
  }

  function poser(e) {
    e.preventDefault();
    const texte = new FormData(e.target).get('question').trim();
    if (!texte) return;
    e.target.reset();
    const trouvees = chercher(texte);
    ajouter(
      msg('moi', { texte }),
      trouvees.length
        ? msg('agent', { texte: 'Voici ce que j’ai trouvé dans le cours de référence. Quelle notion veux-tu voir ?', choix: trouvees })
        : msg('agent', { texte: 'Je n’ai pas de cours de référence sur ce sujet, et je préfère ne rien inventer. Demande à ton enseignant, ou choisis une notion :', notions: true }),
    );
  }

  const puce = (id, cle) => <button key={cle ?? id} className="bouton-doux" onClick={() => choisir(id)}>{parId[id].titre}</button>;

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Parler avec mon agent Edu+</h1>
      <div className="flex flex-col gap-3 pb-4" aria-live="polite">
        {messages.map((m) => {
          if (m.de === 'moi') return <p key={m.id} className="max-w-[85%] self-end rounded-2xl bg-accent px-4 py-2 text-sur-accent">{m.texte}</p>;
          return (
            <div key={m.id} className="carte flex max-w-[95%] flex-col gap-2 self-start">
              {m.texte && <p>{m.texte}</p>}
              {m.cours && (
                <>
                  <p className="font-bold">{parId[m.cours].titre} : à retenir</p>
                  <p className="whitespace-pre-line">{m.regle}</p>
                  <p className="whitespace-pre-line rounded-xl bg-fond p-3 font-medium">Exemple : {m.exemple}</p>
                  <p className="text-xs text-doux">Source : cours de référence Edu+, notion « {parId[m.cours].titre} » (en cours de validation par un enseignant)</p>
                </>
              )}
              {m.exercice && (
                <>
                  <p className="font-semibold">{m.exercice.question}</p>
                  {m.exercice.choix.map((c) => (
                    <button key={c.texte} disabled={!!m.choisi} onClick={() => repondre(m, c)}
                      className={`bouton-doux text-left ${m.choisi && c.juste ? 'border-2 border-emerald-500' : ''} ${m.choisi === c && !c.juste ? 'border-2 border-red-500' : ''}`}>{c.texte}</button>
                  ))}
                </>
              )}
              {m.notions && <div className="flex flex-wrap gap-2">{COMPETENCES.map((c) => puce(c.id))}</div>}
              {m.choix && <div className="flex flex-wrap gap-2">{m.choix.map((id) => puce(id))}</div>}
              {m.actions && (
                <>
                  {m.conseil && <p className="font-medium">{m.conseil.raison}</p>}
                  <div className="flex flex-wrap gap-2">
                    {m.conseil && <button className="bouton" onClick={() => choisir(m.conseil.vers)}>{parId[m.conseil.vers].titre}</button>}
                    <button className={m.conseil ? 'bouton-doux' : 'bouton'} onClick={() => ajouter(msg('moi', { texte: 'Encore une question' }), msg('agent', { exercice: exerciceDe(m.competence, graine(), contenu) }))}>Encore une question</button>
                    <button className="bouton-doux" onClick={() => ajouter(msg('moi', { texte: 'Autre notion' }), msg('agent', { texte: 'Laquelle ?', notions: true }))}>Autre notion</button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      <form onSubmit={poser} className="sticky bottom-20 z-[5] flex gap-2 bg-fond py-2 md:bottom-0">
        <input name="question" maxLength={200} autoComplete="off" aria-label="Ta question" placeholder="Ex. comment utiliser Pythagore ?" className="min-h-12 min-w-0 flex-1 rounded-xl border border-trait bg-carte px-3" />
        <button className="bouton">Envoyer</button>
      </form>
      <div ref={bas} />
    </div>
  );
}
