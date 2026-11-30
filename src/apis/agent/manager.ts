import http from '@/utils/http'

const BASE_URL = '/agent/manager'

export interface AgentResp {
  id: string
  code: string
  name: string
  alias: string
  inviteCode?: string
  remark?: string
  status: number
  createTime: string
  updateTime: string
  createUser?: string
  updateUser?: string
  createUserString?: string
  updateUserString?: string
}

export interface AgentQuery {
  code?: string
  name?: string
  alias?: string
  status?: number
  sort?: string[]
}

export interface AgentReq {
  code: string
  name: string
  alias: string
  inviteCode?: string
  remark?: string
  status: number
}

export interface AgentOption {
  code: string
  name: string
}

/**
 * 分页查询代理商
 */
export function listAgent(query: AgentQuery) {
  return http.get(`${BASE_URL}/page`, query)
}

/**
 * 查询代理商详情
 */
export function getAgent(id: string) {
  return http.get<AgentResp>(`${BASE_URL}/${id}`)
}

/**
 * 新增代理商
 */
export function createAgent(data: AgentReq) {
  return http.post(BASE_URL, data)
}

/**
 * 修改代理商
 */
export function updateAgent(data: AgentReq, id: string) {
  return http.put(`${BASE_URL}/${id}`, data)
}

/**
 * 删除代理商
 */
export function deleteAgent(id: string) {
  return http.delete(`${BASE_URL}/${id}`)
}

/**
 * 导出代理商
 */
export function exportAgent(query: AgentQuery) {
  return http.download(`${BASE_URL}/export`, query)
}

/**
 * 获取代理商下拉选项
 */
export function listAgentOptions() {
  return http.get<AgentOption[]>(`${BASE_URL}/options`)
}

/**
 * 获取代理商账户余额
 */
export function getAgentBalance(agentCode: string) {
  return http.get<{ balance: number; agentCode: string; agentName: string }>(`/education/agent/account/balance/${agentCode}`)
}

/**
 * 代理商充值请求参数
 */
export interface AgentRechargeReq {
  agentCode: string
  amount: number
  remark?: string
}

/**
 * 代理商充值
 */
export function rechargeAgent(data: AgentRechargeReq) {
  return http.post('/education/agent/account/recharge', data)
}
