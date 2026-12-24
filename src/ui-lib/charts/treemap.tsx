import { TreemapChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { init, use as register, type EChartsType } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'

import { useChartColors } from './colors'

register([TreemapChart, TooltipComponent, CanvasRenderer])

export interface TreemapGroup {
  name: string
  items: {
    id: string
    /** First line of the label */
    name: string
    /** Second line of the label */
    detail: string
    tooltip: string
    size: number
    colour: string
  }[]
}

/** Boxes sized by value, in groups. Heavy: load it lazily. Fills its positioned parent. */
export function Treemap({
  label,
  groups,
  onSelect,
}: {
  /** Says in words what the chart shows, for screen readers */
  label: string
  groups: TreemapGroup[]
  onSelect: (id: string) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const chart = useRef<EChartsType>(undefined)
  const select = useRef(onSelect)
  const colors = useChartColors()

  useEffect(() => {
    select.current = onSelect
  }, [onSelect])

  useEffect(() => {
    const element = container.current!
    const created = init(element)
    chart.current = created
    created.on('click', ({ data }) => {
      const { id, isGroup } = data as { id?: string; isGroup?: boolean }
      if (id && !isGroup) select.current(id)
    })
    const observer = new ResizeObserver(() => created.resize())
    observer.observe(element)
    return () => {
      observer.disconnect()
      created.dispose()
    }
  }, [])

  useEffect(() => {
    const font = getComputedStyle(container.current!).fontFamily
    chart.current?.setOption({
      textStyle: { fontFamily: font },
      tooltip: {
        // Drawn on the canvas, so names are never read as HTML
        renderMode: 'richText',
        confine: true,
        backgroundColor: colors.background,
        borderColor: colors.border,
        textStyle: { color: colors.strongText, fontSize: 12 },
        formatter: ({ data }: { data: { tooltip?: string } }) => data.tooltip ?? '',
      },
      series: [
        {
          type: 'treemap',
          // Live prices redraw it often, which would leave boxes stuck halfway. Has to be set
          // here: the series' own default overrides the chart's.
          animation: false,
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          label: {
            color: colors.strongText,
            fontSize: 11,
            lineHeight: 15,
            padding: 2,
            formatter: ({ data }: { data: { name: string; detail?: string } }) =>
              data.detail ? `{name|${data.name}}\n${data.detail}` : data.name,
            rich: { name: { fontWeight: 600, fontSize: 12, lineHeight: 16 } },
          },
          levels: [
            { itemStyle: { gapWidth: 4, borderWidth: 0, borderColor: colors.background } },
            {
              itemStyle: { gapWidth: 3, borderWidth: 0, color: colors.background },
              upperLabel: { show: true, height: 22, color: colors.text, fontSize: 11 },
              emphasis: { upperLabel: { show: true, color: colors.strongText } },
            },
          ],
          data: groups.map(({ name, items }) => ({
            id: `group ${name}`,
            isGroup: true,
            name,
            cursor: 'default',
            itemStyle: { borderColor: colors.background },
            children: items.map(({ id, name, detail, tooltip, size, colour }) => ({
              id,
              name,
              detail,
              tooltip,
              value: size,
              itemStyle: { color: colour, borderRadius: 4 },
            })),
          })),
        },
      ],
    })
  }, [groups, colors])

  return <div ref={container} role="img" aria-label={label} className="absolute inset-0" />
}
