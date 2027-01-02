import { describe, expect, it } from "vitest"
import { due, indiaNow, type Device } from "./schedule"

const device: Device = { nudge_time: "21:00", recaps: true, monthly_day: 15, last_nudge: null, last_recap: null }
// 2027-01-03 is a Sunday.
const at = (date: string, time: string) => ({ date, time })

describe("India time", () => {
    it("converts from UTC", () => {
        expect(indiaNow(new Date("2027-01-02T20:00:00Z"))).toEqual({ date: "2027-01-03", time: "01:30" })
    })
})

describe("what is due", () => {
    it("nudges at her time, once a day", () => {
        expect(due(device, at("2027-01-04", "20:59"))).toEqual([])
        expect(due(device, at("2027-01-04", "21:00"))).toEqual(["nudge"])
        expect(due({ ...device, last_nudge: "2027-01-04" }, at("2027-01-04", "21:05"))).toEqual([])
    })
    it("does not send a stale nudge hours later", () => {
        expect(due(device, at("2027-01-04", "23:00"))).toEqual([])
    })
    it("respects off", () => {
        expect(due({ ...device, nudge_time: null }, at("2027-01-04", "21:00"))).toEqual([])
        expect(due({ ...device, recaps: false }, at("2027-01-03", "18:00"))).toEqual([])
    })
    it("recaps on Sunday evening and on the monthly date", () => {
        expect(due(device, at("2027-01-03", "18:00"))).toEqual(["recap"])
        expect(due(device, at("2027-01-15", "18:00"))).toEqual(["recap"])
        expect(due(device, at("2027-01-14", "18:00"))).toEqual([])
    })
})
