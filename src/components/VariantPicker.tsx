import { Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { getProduct, getVariant, variantMrp, variantPrice } from '../data/products';
import { discountPercent, formatINR } from '../lib/format';
import { MAX_QTY_PER_LINE } from '../lib/pricing';
import { Modal } from './Modal';

interface VariantPickerProps {
  productId: string | null;
  onClose: () => void;
}

/**
 * Variant + quantity chooser. Bottom sheet on phones, centred two-column
 * dialog on desktop. Keyboard friendly with roving radio options.
 */
export function VariantPicker({ productId, onClose }: VariantPickerProps) {
  const product = productId ? getProduct(productId) : undefined;
  const { state, dispatch } = useStore();
  const { showToast } = useToast();
  const { closeWishlist } = useUI();
  const navigate = useNavigate();

  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!productId) return;
    const nextProduct = getProduct(productId);
    setVariantId(nextProduct?.variants[0]?.id ?? '');
    setQuantity(1);
  }, [productId]);

  if (!product) return null;

  const variant = getVariant(product, variantId) ?? product.variants[0];
  const unitPrice = variantPrice(product, variant);
  const unitMrp = variantMrp(product, variant);
  const off = discountPercent(unitPrice, unitMrp);

  const inBagQty =
    state.items.find((item) => item.productId === product.id && item.variantId === variant.id)
      ?.quantity ?? 0;
  const remaining = Math.max(0, MAX_QTY_PER_LINE - inBagQty);
  const selectVariant = (nextVariantId: string, focus = false) => {
    setVariantId(nextVariantId);
    const nextIndex = product.variants.findIndex((entry) => entry.id === nextVariantId);
    const nextInBag =
      state.items.find((item) => item.productId === product.id && item.variantId === nextVariantId)
        ?.quantity ?? 0;
    const nextRemaining = Math.max(0, MAX_QTY_PER_LINE - nextInBag);
    setQuantity((current) => Math.max(1, Math.min(current, nextRemaining || 1)));
    if (focus && nextIndex >= 0) {
      window.requestAnimationFrame(() => optionRefs.current[nextIndex]?.focus());
    }
  };

  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (index + direction + product.variants.length) % product.variants.length;
    selectVariant(product.variants[nextIndex].id, true);
  };

  const addQuantity = Math.min(quantity, Math.max(remaining, 1));

  const handleAdd = () => {
    if (remaining <= 0) return;
    dispatch({
      type: 'ADD_ITEM',
      productId: product.id,
      variantId: variant.id,
      quantity: addQuantity,
    });
    closeWishlist();
    onClose();
    showToast(`Added ${addQuantity} × ${product.name} (${variant.label}) to your bag.`, {
      tone: 'success',
      action: { label: 'View bag', onClick: () => navigate('/bag') },
    });
  };

  return (
    <Modal
      open={Boolean(productId)}
      onClose={onClose}
      labelledBy="variant-picker-title"
      className="picker-panel"
      variant="sheet"
    >
      <button
        type="button"
        className="icon-btn icon-btn--solid picker-close"
        aria-label="Close variant picker"
        onClick={onClose}
      >
        <X size={20} strokeWidth={2.4} />
      </button>

      <div className="picker-media" style={{ background: product.tint }}>
        <img src={product.image} alt={product.imageAlt} width={800} height={1000} />
        <span className="sticker sticker--tag">{product.tag}</span>
      </div>

      <div className="picker-info">
        <div className="picker-head">
          <div className="picker-mobile-thumb" style={{ background: product.tint }}>
            <img src={product.image} alt="" width={800} height={1000} />
          </div>
          <div>
            <p className="eyebrow">
              {product.brand} <span aria-hidden="true">·</span> {product.category}
            </p>
            <h2 id="variant-picker-title">{product.name}</h2>
          </div>
        </div>

        <p className="picker-desc">{product.description}</p>

        <div className="picker-price">
          <strong>{formatINR(unitPrice)}</strong>
          <span className="price-mrp">{formatINR(unitMrp)}</span>
          <span className="price-off">{off}% off</span>
        </div>

        <fieldset className="picker-fieldset">
          <legend id="variant-group-label" className="picker-legend">
            Pick your {product.variantLabel.toLowerCase()}
            <span>{variant.label}</span>
          </legend>
          <div
            className="variant-options"
            role="radiogroup"
            aria-labelledby="variant-group-label"
          >
            {product.variants.map((option, index) => {
              const selected = option.id === variant.id;
              const delta = option.priceDelta ?? 0;
              return (
                <button
                  key={option.id}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  className={`variant-option${selected ? ' is-selected' : ''}`}
                  onClick={() => selectVariant(option.id)}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                >
                  {option.swatch && (
                    <span
                      className="variant-swatch"
                      style={{ background: option.swatch }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="variant-option__label">{option.label}</span>
                  {delta > 0 && <span className="variant-option__delta">+{formatINR(delta)}</span>}
                  {selected && (
                    <span className="variant-option__check" aria-hidden="true">
                      <Check size={14} strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="picker-qty-row">
          <span id="variant-qty-label" className="picker-qty-label">
            Quantity
          </span>
          <div className="stepper" role="group" aria-labelledby="variant-qty-label">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <Minus size={16} strokeWidth={2.5} />
            </button>
            <output aria-live="polite">{quantity}</output>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={remaining === 0 || quantity >= remaining}
              onClick={() => setQuantity((value) => Math.min(remaining, value + 1))}
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {inBagQty > 0 && (
          <p className="picker-note" role="status">
            {remaining === 0
              ? `You already have the max (${MAX_QTY_PER_LINE}) of this variant in your bag.`
              : `${inBagQty} already in your bag — you can add ${remaining} more.`}
          </p>
        )}

        <button
          type="button"
          className="btn btn--primary btn--lg picker-add"
          disabled={remaining === 0}
          onClick={handleAdd}
        >
          {remaining === 0 ? (
            'Max quantity already in bag'
          ) : (
            <>
              <ShoppingBag size={19} strokeWidth={2.2} />
              Add to bag · {formatINR(unitPrice * addQuantity)}
            </>
          )}
        </button>

        <p className="picker-secure">
          <Truck size={15} aria-hidden="true" /> Free delivery over ₹999
          <span aria-hidden="true">·</span>
          <ShieldCheck size={15} aria-hidden="true" /> 7-day easy returns
        </p>
      </div>
    </Modal>
  );
}
