/**
 * 后台全局事件
 *
 * @module utils/sys/mittBus
 * @author Art Design Pro Team
 */
import mitt from 'mitt'

export default mitt<{
  attachmentAdded: void
  openSetting: void
  openSearchDialog: void
  openLockScreen: void
}>()
