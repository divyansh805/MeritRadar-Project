'use client';

import {
  motion,
  MotionValue,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  type SpringOptions,
  AnimatePresence,
} from 'motion/react';
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

const DEFAULT_BASE_SIZE = 42;
const DEFAULT_MAGNIFICATION = 56;
const DEFAULT_DISTANCE = 110;
const DEFAULT_PANEL_HEIGHT = 56;

export type DockProps = {
  children: React.ReactNode;
  className?: string;
  distance?: number;
  panelHeight?: number;
  baseSize?: number;
  magnification?: number;
  spring?: SpringOptions;
  ariaLabel?: string;
};

export type DockItemProps = {
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false';
  active?: boolean;
};

export type DockLabelProps = {
  className?: string;
  children: React.ReactNode;
};

export type DockIconProps = {
  className?: string;
  children: React.ReactNode;
};

export type DocContextType = {
  mouseX: MotionValue<number>;
  spring: SpringOptions;
  baseSize: number;
  magnification: number;
  distance: number;
  disableHoverMagnify: boolean;
  hoveredItemId: string | null;
  setHoveredItemId: React.Dispatch<React.SetStateAction<string | null>>;
};

export type DockProviderProps = {
  children: React.ReactNode;
  value: DocContextType;
};

const DockContext = createContext<DocContextType | undefined>(undefined);

function DockProvider({ children, value }: DockProviderProps) {
  return <DockContext.Provider value={value}>{children}</DockContext.Provider>;
}

function useDock() {
  const context = useContext(DockContext);
  if (!context) {
    throw new Error('useDock must be used within a DockProvider');
  }
  return context;
}

function Dock({
  children,
  className,
  spring = { mass: 0.12, stiffness: 260, damping: 20 },
  baseSize = DEFAULT_BASE_SIZE,
  magnification = DEFAULT_MAGNIFICATION,
  distance = DEFAULT_DISTANCE,
  panelHeight = DEFAULT_PANEL_HEIGHT,
  ariaLabel = 'Application dock',
}: DockProps) {
  const mouseX = useMotionValue(Infinity);
  const shouldReduceMotion = useReducedMotion();
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(hover: none), (pointer: coarse)');
    const syncPointerMode = () => setIsTouchDevice(media.matches);
    syncPointerMode();
    media.addEventListener?.('change', syncPointerMode);
    return () => media.removeEventListener?.('change', syncPointerMode);
  }, []);

  const disableHoverMagnify = Boolean(shouldReduceMotion) || isTouchDevice;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || disableHoverMagnify) return;
    // clientX matches getBoundingClientRect().left regardless of scroll offset
    mouseX.set(e.clientX);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    mouseX.set(Infinity);
    setHoveredItemId(null);
  };

  return (
    <div className='mx-auto flex max-w-full items-center justify-center overflow-visible'>
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          'mx-auto flex w-fit items-center gap-2 sm:gap-3 rounded-2xl bg-gray-50 px-2.5 sm:px-3.5 dark:bg-neutral-900 overflow-visible',
          className
        )}
        style={{ height: panelHeight }}
        role='toolbar'
        aria-label={ariaLabel}
      >
        <DockProvider
          value={{
            mouseX,
            spring,
            baseSize,
            magnification,
            distance,
            disableHoverMagnify,
            hoveredItemId,
            setHoveredItemId,
          }}
        >
          {children}
        </DockProvider>
      </div>
    </div>
  );
}

let itemAutoId = 0;

function DockItem({
  children,
  className,
  onClick,
  ariaLabel,
  ariaCurrent,
  active = false,
}: DockItemProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const [instanceId] = useState(() => `dock-item-${++itemAutoId}`);

  const {
    distance,
    baseSize,
    magnification,
    mouseX,
    spring,
    disableHoverMagnify,
    hoveredItemId,
    setHoveredItemId,
  } = useDock();

  const isLocalHovered = hoveredItemId === instanceId;

  // Measure the stationary outer slot so neighbor scaling never shifts hit targets
  const mouseDistance = useTransform(mouseX, (val) => {
    if (disableHoverMagnify || !Number.isFinite(val)) return distance + 1;
    const domRect = slotRef.current?.getBoundingClientRect();
    if (!domRect || domRect.width === 0) return distance + 1;
    return val - (domRect.left + domRect.width / 2);
  });

  const maxScale = Math.max(1, magnification / Math.max(1, baseSize));
  const scaleTransform = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [1, maxScale, 1]
  );
  const liftTransform = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [0, -4, 0]
  );

  const scale = useSpring(scaleTransform, spring);
  const y = useSpring(liftTransform, spring);

  const activateHover = (pointerType?: string) => {
    if (pointerType === 'touch') return;
    setHoveredItemId(instanceId);
  };

  const deactivateHover = (pointerType?: string) => {
    if (pointerType === 'touch') return;
    setHoveredItemId((prev) => (prev === instanceId ? null : prev));
  };

  const labelNodes: React.ReactElement<Record<string, unknown>>[] = [];
  const innerNodes: React.ReactNode[] = [];

  Children.forEach(children, (child, index) => {
    if (isValidElement(child) && child.type === DockLabel) {
      labelNodes.push(
        cloneElement(child as React.ReactElement<Record<string, unknown>>, {
          key: child.key ?? `dock-label-${index}`,
          isHovered: isLocalHovered,
        })
      );
    } else if (isValidElement(child)) {
      innerNodes.push(
        child.key != null
          ? child
          : cloneElement(child as React.ReactElement, {
              key: `dock-child-${index}`,
            })
      );
    } else {
      innerNodes.push(child);
    }
  });

  return (
    <div
      ref={slotRef}
      style={{ width: baseSize, height: baseSize }}
      className='relative inline-flex shrink-0 items-center justify-center overflow-visible'
      onPointerEnter={(e) => activateHover(e.pointerType)}
      onPointerLeave={(e) => deactivateHover(e.pointerType)}
    >
      {labelNodes}
      <motion.button
        type='button'
        style={
          disableHoverMagnify
            ? undefined
            : {
                scale,
                y,
                transformOrigin: 'bottom center',
              }
        }
        onFocus={() => setHoveredItemId(instanceId)}
        onBlur={() => setHoveredItemId((prev) => (prev === instanceId ? null : prev))}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-current={ariaCurrent}
        data-active={active ? 'true' : 'false'}
        data-hovered={isLocalHovered ? 'true' : 'false'}
        className={cn(
          'relative inline-flex h-full w-full items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] dark:focus-visible:ring-teal-400',
          className
        )}
      >
        {innerNodes}
      </motion.button>
    </div>
  );
}

function DockLabel({ children, className, ...rest }: DockLabelProps) {
  const restProps = rest as Record<string, unknown>;
  const isHovered = Boolean(restProps['isHovered']);

  return (
    <AnimatePresence>
      {isHovered && (
        <motion.div
          initial={{ opacity: 0, y: 4, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.96 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
          className={cn(
            'pointer-events-none absolute bottom-full left-1/2 z-50 mb-2.5 w-fit -translate-x-1/2 whitespace-nowrap rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 shadow-md dark:border-neutral-800 dark:bg-neutral-800 dark:text-white',
            className
          )}
          role='tooltip'
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DockIcon({ children, className }: DockIconProps) {
  return (
    <span
      aria-hidden='true'
      className={cn('flex h-5 w-5 items-center justify-center pointer-events-none', className)}
    >
      {children}
    </span>
  );
}

export { Dock, DockIcon, DockItem, DockLabel };
