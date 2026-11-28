/**
 * Minecraft 原版皮肤：把 HeroUI 组件统一套上像素风格的类名，
 * 具体外观集中在 styles.css 的 .mc-* 规则里维护。
 */

import type { ComponentProps, ComponentType } from 'react'
import {
  Accordion as HeroAccordion,
  AccordionItem as HeroAccordionItem,
  Button as HeroButton,
  Card as HeroCard,
  CardBody as HeroCardBody,
  Chip as HeroChip,
  Input as HeroInput,
  Modal as HeroModal,
  Progress as HeroProgress,
  Tooltip as HeroTooltip,
} from '@heroui/react'

type SlotNames = Record<string, unknown>

/** HeroUI 的部分组件没有在类型里声明 classNames，这里放宽以便统一注入皮肤类名。 */
const slotted = <P,>(component: unknown) => component as ComponentType<P & { classNames?: SlotNames }>

const SlottedChip = slotted<ComponentProps<typeof HeroChip>>(HeroChip)
const SlottedCard = slotted<ComponentProps<typeof HeroCard>>(HeroCard)
const SlottedCardBody = slotted<ComponentProps<typeof HeroCardBody>>(HeroCardBody)
const SlottedInput = slotted<ComponentProps<typeof HeroInput>>(HeroInput)
const SlottedProgress = slotted<ComponentProps<typeof HeroProgress>>(HeroProgress)
const SlottedTooltip = slotted<ComponentProps<typeof HeroTooltip>>(HeroTooltip)
const SlottedModal = slotted<ComponentProps<typeof HeroModal>>(HeroModal)
const SlottedAccordion = slotted<ComponentProps<typeof HeroAccordion>>(HeroAccordion)
const SlottedAccordionItem = slotted<ComponentProps<typeof HeroAccordionItem>>(HeroAccordionItem)

const merge = (base: string, extra?: unknown): string =>
  typeof extra === 'string' && extra.trim() ? `${base} ${extra}` : base

// HeroUI 的 Button 不支持 classNames 分槽，只认 className
export function McButton(props: ComponentProps<typeof HeroButton>) {
  const { className, ...rest } = props
  return <HeroButton {...rest} className={merge('mc-btn', className)} />
}

export function McChip(props: ComponentProps<typeof HeroChip>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroChip> & { classNames?: SlotNames }
  return <SlottedChip
    {...rest}
    classNames={{ ...classNames, base: merge('mc-chip', classNames?.base), content: merge('mc-chip-content', classNames?.content) }}
  />
}

export function McCard(props: ComponentProps<typeof HeroCard>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroCard> & { classNames?: SlotNames }
  return <SlottedCard
    {...rest}
    classNames={{ ...classNames, base: merge('mc-card', classNames?.base), body: merge('mc-card-body', classNames?.body) }}
  />
}

export function McCardBody(props: ComponentProps<typeof HeroCardBody>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroCardBody> & { classNames?: SlotNames }
  return <SlottedCardBody {...rest} classNames={{ ...classNames, base: merge('mc-card-body', classNames?.base) }} />
}

export function McInput(props: ComponentProps<typeof HeroInput>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroInput> & { classNames?: SlotNames }
  return <SlottedInput
    {...rest}
    classNames={{
      ...classNames,
      base: merge('mc-input', classNames?.base),
      input: merge('mc-input-field', classNames?.input),
      inputWrapper: merge('mc-input-wrapper', classNames?.inputWrapper),
      clearButton: merge('mc-input-clear', classNames?.clearButton),
    }}
  />
}

export interface McOption {
  value: string
  label: string
}

/** 自绘下拉框：原生 select 换成 Minecraft 的凹陷方框，避免组件库内部样式压不住。 */
export function McSelect({ value, options, onChange, ariaLabel }: {
  value: string
  options: McOption[]
  onChange: (value: string) => void
  ariaLabel: string
}) {
  return <div className="mc-select">
    <select aria-label={ariaLabel} value={value} onChange={event => onChange(event.target.value)}>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </div>
}

/** 自绘开关：MC 选项界面那种方块拨杆，关闭灰、开启绿。 */
export function McToggle({ checked, onChange, label }: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  return <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    className={`mc-toggle${checked ? ' on' : ''}`}
    onClick={() => onChange(!checked)}
  ><i/></button>
}

export function McProgress(props: ComponentProps<typeof HeroProgress>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroProgress> & { classNames?: SlotNames }
  return <SlottedProgress
    {...rest}
    classNames={{
      ...classNames,
      base: merge('mc-progress', classNames?.base),
      track: merge('mc-progress-track', classNames?.track),
      indicator: merge('mc-progress-bar', classNames?.indicator),
    }}
  />
}

export function McTooltip(props: ComponentProps<typeof HeroTooltip>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroTooltip> & { classNames?: SlotNames }
  return <SlottedTooltip
    {...rest}
    classNames={{ ...classNames, base: merge('mc-tooltip', classNames?.base), content: merge('mc-tooltip-content', classNames?.content) }}
  />
}

export function McModal(props: ComponentProps<typeof HeroModal>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroModal> & { classNames?: SlotNames }
  return <SlottedModal
    {...rest}
    classNames={{
      ...classNames,
      base: merge('mc-modal', classNames?.base),
      header: merge('mc-modal-header', classNames?.header),
      body: merge('mc-modal-body', classNames?.body),
      footer: merge('mc-modal-footer', classNames?.footer),
      backdrop: merge('mc-modal-backdrop', classNames?.backdrop),
      closeButton: merge('mc-modal-close', classNames?.closeButton),
    }}
  />
}

export function McAccordion(props: ComponentProps<typeof HeroAccordion>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroAccordion> & { classNames?: SlotNames }
  return <SlottedAccordion
    {...rest}
    classNames={{ ...classNames, base: merge('mc-accordion', classNames?.base) }}
  />
}

export function McAccordionItem(props: ComponentProps<typeof HeroAccordionItem>) {
  const { classNames, ...rest } = props as ComponentProps<typeof HeroAccordionItem> & { classNames?: SlotNames }
  return <SlottedAccordionItem
    {...rest}
    classNames={{
      ...classNames,
      base: merge('mc-accordion-item', classNames?.base),
      heading: merge('mc-accordion-heading', classNames?.heading),
      trigger: merge('mc-accordion-trigger', classNames?.trigger),
      title: merge('mc-accordion-title', classNames?.title),
      content: merge('mc-accordion-content', classNames?.content),
      indicator: merge('mc-accordion-indicator', classNames?.indicator),
    }}
  />
}
