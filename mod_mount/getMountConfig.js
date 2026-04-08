import { createAdKey } from './resolver/adKey'
import { createFunKey } from './resolver/funKey'
import { createTuiguangKey } from './resolver/tuiguangKey'
import { createH5Jump } from './resolver/h5Jump'

const TAG = 'getMountConfig->>'

/**
 * 创建 getMountConfig 实例
 *
 * @param {object} options 各项目差异配置
 * @param {string}   options.extraInitKey  初始化时额外从 queryInfo 取出的字段名，如 novel 传 'num'，yingshi 传 'eid'
 * @param {function} options.getXMid       (mountInfo) => x_mid 的值，如 novel: info => info.cartoon_id
 * @param {function} options.getXEid       (mountInfo) => x_eid 的值，如 novel: info => info.num
 *
 * @example
 * // h5_novel
 * export const getMountConfig = createMountConfig({
 *   extraInitKey: 'num',
 *   getXMid: (info) => info.cartoon_id,
 *   getXEid: (info) => info.num,
 * })
 *
 * // h5_yingshi
 * export const getMountConfig = createMountConfig({
 *   extraInitKey: 'eid',
 *   getXMid: (info) => info.mid,
 *   getXEid: (info) => info.eid,
 * })
 */
export function createMountConfig(options = {}) {
  const resolverConfig = {
    getXMid: options.getXMid || ((info) => info.mid),
    getXEid: options.getXEid || ((info) => info.eid),
  }

  const adKey       = createAdKey(resolverConfig)
  const funKey      = createFunKey(resolverConfig)
  const tuiguangKey = createTuiguangKey(resolverConfig)
  const h5Jump      = createH5Jump(resolverConfig)
  const resolvers   = [adKey, funKey, tuiguangKey]

  return {
    queryMountConfig(queryInfo, AppConfig, resolveJump = false) {
      if (resolveJump) {
        h5Jump.resolve({}, queryInfo, AppConfig)
        console.log(TAG, 'loadH5JumpParamsFromOut H5跳转参数解析完成', AppConfig.h5JumpParams)
        return
      }

      console.log(TAG, 'loadCommonMountParamsFromOut 开始解析挂载参数 queryInfo:', queryInfo)
      let mountInfo = {}

      // 各项目额外需要初始化的字段
      if (options.extraInitKey) {
        mountInfo[options.extraInitKey] = queryInfo[options.extraInitKey]
      }

      const resolver = resolvers.find(r => r.needResolve(queryInfo))
      console.log(TAG, 'queryMountConfig resolver found:', resolver !== undefined)
      if (!resolver) {
        AppConfig.commonMountInfo = ''
        console.error(TAG, 'loadCommonMountParamsFromOut 挂载参数解析异常')
        return
      }

      mountInfo = resolver.resolve(mountInfo, queryInfo, AppConfig)
      AppConfig.commonMountInfo.updateTime = parseInt(Date.now() / 1000)
      AppConfig.commonMountInfo.source = 'h5'
      console.log(TAG, 'loadCommonMountParamsFromOut 解析完挂载信息 AppConfig.commonMountInfo:', AppConfig.commonMountInfo)
    },

    addMountParams(param, AppConfig) {
      if (AppConfig.commonMountInfo !== '') {
        const resolver = resolvers.find(r => r.needAddParam(param, AppConfig))
        console.log(TAG, 'addMountParams resolver found:', resolver !== undefined)
        if (!resolver) {
          Object.assign(param, { source: 'h5' })
          return param
        }
        return resolver.addParam(param, AppConfig)
      }
      return param
    },

    checkParamsIsOk(params, AppConfig) {
      const resolver = resolvers.find(r => r.needResolve(params))
      if (!resolver) return false
      return resolver.checkParam(params, AppConfig)
    },

    getMountType(AppConfig) {
      if (!AppConfig.commonMountInfo) return ''
      const resolver = resolvers.find(r => r.needAddParam({}, AppConfig))
      if (!resolver) return ''
      return resolver.getMountType(AppConfig)
    },
  }
}

// ─── 项目接入：取消下方对应项目的注释 ───────────────────────────────────────

// h5_novel
// export const getMountConfig = createMountConfig({
//   extraInitKey: 'num',
//   getXMid: (info) => info.cartoon_id,
//   getXEid: (info) => info.num,
// })

// h5_yingshi
// export const getMountConfig = createMountConfig({
//   extraInitKey: 'eid',
//   getXMid: (info) => info.mid,
//   getXEid: (info) => info.eid,
// })
