import { test } from "node:test";
import assert from "node:assert/strict";
import { dashboardHome, loginReturnTo, safeReturnTo, type Profile } from "@/lib/auth-model";

const main: Profile = { id:"main", name:"Zoorca Main Administrator", email:"main@example.test", image:null, phone:null, address:null, role:"admin", sellerStatus:null, sellerSuspended:false, isBanned:false };

test("main and demo administrators share the same workspace regardless of account name or email", () => {
  assert.equal(dashboardHome(main), "/dashboard/admin");
  assert.equal(dashboardHome({...main,id:"demo",name:"Demo Administrator",email:"demo@example.test"}), "/dashboard/admin");
  assert.equal(dashboardHome({...main,role:"buyer",name:"Administrator"}), "/dashboard/user");
  assert.equal(dashboardHome({...main,isBanned:true}), "/unauthorized");
});

test("buyer and seller roles retain separate workspaces and seller status guard", () => {
  assert.equal(dashboardHome({...main,role:"buyer"}), "/dashboard/user");
  for(const sellerStatus of ["pending","approved","rejected"] as const) {
    assert.equal(dashboardHome({...main,role:"seller",sellerStatus}), "/dashboard/seller");
  }
  assert.equal(dashboardHome({...main,role:"seller",sellerSuspended:true}), "/dashboard/seller");
  assert.equal(dashboardHome({...main,role:"seller",isBanned:true}), "/unauthorized");
});

test("dashboard default and OAuth return use internal route; explicit checkout and safe redirects preserved", () => {
  assert.equal(loginReturnTo(null,"buy"),"/dashboard");
  assert.equal(loginReturnTo("/checkout","buy"),"/checkout");
  assert.equal(loginReturnTo("/account","buy"),"/account");
  assert.equal(loginReturnTo("/dashboard/admin","buy"),"/dashboard/admin");
  assert.equal(loginReturnTo(null,"sell"),"/seller/apply");
  assert.equal(loginReturnTo("//evil.example","buy"),"/account");
  assert.equal(loginReturnTo("https://evil.example/checkout","buy"),"/account");
  assert.equal(loginReturnTo("/dashboard/unknown","buy"),"/account");
  assert.equal(safeReturnTo("/dashboard"),"/dashboard");
});
