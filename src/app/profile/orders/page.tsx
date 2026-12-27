"use client"

import { useTranslation } from "@/lib/i18n/provider";

import { useEffect, useState } from "react"

import { readCheckoutOrders, type CheckoutOrder } from "@/lib/checkout"
import { ProfileList } from "../components/list"

export default function OrdersPage() {
  const { t, locale } = useTranslation();
  const [orders, setOrders] = useState<CheckoutOrder[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    queueMicrotask(() => {
      setOrders(readCheckoutOrders())
      setReady(true)
    })
  }, [])

  const items = orders.map((order) => {
    const isMembershipOrder = order.source === "membership" || order.items.length === 0
    return {
      id: order.orderId,
      title: t("订单 {id}", { id: order.orderId }),
      description: isMembershipOrder
        ? `${t(order.membershipPlan?.name ?? "会员方案")} · ${t(order.membershipPlan?.billing ?? "")} · ${t(order.paymentMethod)}`
        : `${(order.items.length === 1 ? t("1 个模型") : t("{count} 个模型", { count: order.items.length }))} · ${t(order.deliveryMethod)} · ${t(order.paymentMethod)}`,
      date: new Date(order.createdAt).toLocaleDateString(locale),
      status: order.status,
      price: `¥${order.total}`,
      href: "#",
    }
  })

  return (
    <ProfileList
      title={t("我的订单")}
      description={t("查看你的订单历史")}
      items={items}
      emptyText={ready ? t("还没有订单记录") : t("正在读取订单")}
    />
  )
}
