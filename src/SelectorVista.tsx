import { IconoCarro, IconoCasa } from './Iconos';

type Props = {
  enSuper: boolean;
  /** Productos ya en el carro: se muestran como contador en la pestaña Super. */
  enCarro: number;
  onCambiar: (enSuper: boolean) => void;
};

export function SelectorVista({ enSuper, enCarro, onCambiar }: Props) {
  return (
    <nav className="selector-vista" aria-label="Vista">
      <button aria-current={enSuper ? undefined : 'page'} onClick={() => enSuper && onCambiar(false)}>
        <IconoCasa />
        Casa
      </button>
      <button aria-current={enSuper ? 'page' : undefined} onClick={() => !enSuper && onCambiar(true)}>
        <IconoCarro />
        Super
        {!enSuper && enCarro > 0 && (
          <span className="selector-contador" aria-label={`${enCarro} en el carro`}>{enCarro}</span>
        )}
      </button>
    </nav>
  );
}
