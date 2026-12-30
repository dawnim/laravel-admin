import { useBreakpoints } from '@vueuse/core'
import { useSettingStore } from '@/store/modules/setting'
import { MenuTypeEnum } from '@/enums/appEnum'
import { mittBus } from '@/utils/sys'

export function useSettingsPanel(props: { open?: boolean }) {
  const settings = useSettingStore()
  const showDrawer = ref(props.open ?? false)
  const mobile = useBreakpoints({ tablet: 1000 }).smaller('tablet')
  let desktop: Pick<typeof settings, 'menuType' | 'menuOpen'> | undefined

  watch(
    mobile,
    (small) => {
      if (small) {
        desktop = { menuType: settings.menuType, menuOpen: settings.menuOpen }
        settings.$patch({ menuType: MenuTypeEnum.LEFT, menuOpen: false })
      } else if (desktop) {
        settings.$patch(desktop)
      }
    },
    { immediate: true }
  )

  watch(
    () => props.open,
    (value) => (showDrawer.value = !!value)
  )
  const open = () => (showDrawer.value = true)
  let timer: ReturnType<typeof setTimeout>
  function handleOpen() {
    clearTimeout(timer)
    timer = setTimeout(() => document.body.classList.add('theme-change'), 500)
  }
  function handleClose() {
    clearTimeout(timer)
    document.body.classList.remove('theme-change')
  }
  onMounted(() => mittBus.on('openSetting', open))
  onUnmounted(() => {
    mittBus.off('openSetting', open)
    handleClose()
  })
  return { showDrawer, handleOpen, handleClose }
}
