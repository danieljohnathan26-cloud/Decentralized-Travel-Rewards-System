import { describe, it, expect, beforeEach } from "vitest";
import { uintCV, principalCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_AMOUNT = 101;
const ERR_INSUFFICIENT_BALANCE = 102;
const ERR_PAUSED = 103;
const ERR_INVALID_PRINCIPAL = 104;
const ERR_TRANSFER_FAILED = 105;
const ERR_MINT_FAILED = 106;
const ERR_BURN_FAILED = 107;
const ERR_INVALID_DECIMALS = 108;
const ERR_INVALID_NAME = 109;
const ERR_INVALID_SYMBOL = 110;
const ERR_INVALID_URI = 111;
const ERR_ALREADY_PAUSED = 112;
const ERR_NOT_PAUSED = 113;
const ERR_MAX_SUPPLY_EXCEEDED = 114;
const ERR_INVALID_MINTER = 115;
const ERR_INVALID_BURNER = 116;
const ERR_INVALID_SPENDER = 117;
const ERR_INVALID_ALLOWANCE = 118;
const ERR_ALLOWANCE_EXCEEDED = 119;
const ERR_INVALID_EXPIRY = 120;

interface Result<T> {
  ok: boolean;
  value: T;
}

class TravelTokenMock {
  state: {
    contractOwner: string;
    tokenName: string;
    tokenSymbol: string;
    tokenDecimals: number;
    tokenUri: string | null;
    totalSupply: number;
    isPaused: boolean;
    maxSupply: number;
    minter: string;
    burner: string;
    balances: Map<string, number>;
    allowances: Map<string, number>;
  } = {
    contractOwner: "ST1OWNER",
    tokenName: "TravelToken",
    tokenSymbol: "TRVT",
    tokenDecimals: 6,
    tokenUri: null,
    totalSupply: 0,
    isPaused: false,
    maxSupply: 1000000000000,
    minter: "ST1OWNER",
    burner: "ST1OWNER",
    balances: new Map(),
    allowances: new Map(),
  };
  caller: string = "ST1OWNER";
  prints: Array<{ event: string; [key: string]: any }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      contractOwner: "ST1OWNER",
      tokenName: "TravelToken",
      tokenSymbol: "TRVT",
      tokenDecimals: 6,
      tokenUri: null,
      totalSupply: 0,
      isPaused: false,
      maxSupply: 1000000000000,
      minter: "ST1OWNER",
      burner: "ST1OWNER",
      balances: new Map(),
      allowances: new Map(),
    };
    this.caller = "ST1OWNER";
    this.prints = [];
  }

  getName(): Result<string> {
    return { ok: true, value: this.state.tokenName };
  }

  getSymbol(): Result<string> {
    return { ok: true, value: this.state.tokenSymbol };
  }

  getDecimals(): Result<number> {
    return { ok: true, value: this.state.tokenDecimals };
  }

  getBalance(account: string): Result<number> {
    return { ok: true, value: this.state.balances.get(account) || 0 };
  }

  getTotalSupply(): Result<number> {
    return { ok: true, value: this.state.totalSupply };
  }

  getTokenUri(): Result<string | null> {
    return { ok: true, value: this.state.tokenUri };
  }

  getAllowance(owner: string, spender: string): Result<number> {
    const key = `${owner}-${spender}`;
    return { ok: true, value: this.state.allowances.get(key) || 0 };
  }

  getOwner(): Result<string> {
    return { ok: true, value: this.state.contractOwner };
  }

  isContractPaused(): Result<boolean> {
    return { ok: true, value: this.state.isPaused };
  }

  getMaxSupply(): Result<number> {
    return { ok: true, value: this.state.maxSupply };
  }

  getMinter(): Result<string> {
    return { ok: true, value: this.state.minter };
  }

  getBurner(): Result<string> {
    return { ok: true, value: this.state.burner };
  }

  setTokenUri(newUri: string | null): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.tokenUri = newUri;
    return { ok: true, value: true };
  }

  pauseContract(): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.isPaused) return { ok: false, value: ERR_ALREADY_PAUSED };
    this.state.isPaused = true;
    return { ok: true, value: true };
  }

  unpauseContract(): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.state.isPaused) return { ok: false, value: ERR_NOT_PAUSED };
    this.state.isPaused = false;
    return { ok: true, value: true };
  }

  setMinter(newMinter: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMinter === this.caller) return { ok: false, value: ERR_INVALID_PRINCIPAL };
    this.state.minter = newMinter;
    return { ok: true, value: true };
  }

  setBurner(newBurner: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newBurner === this.caller) return { ok: false, value: ERR_INVALID_PRINCIPAL };
    this.state.burner = newBurner;
    return { ok: true, value: true };
  }

  mint(amount: number, recipient: string): Result<boolean> {
    if (this.state.isPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== this.state.minter) return { ok: false, value: ERR_INVALID_MINTER };
    if (amount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    if (this.state.totalSupply + amount > this.state.maxSupply) return { ok: false, value: ERR_MAX_SUPPLY_EXCEEDED };
    const current = this.state.balances.get(recipient) || 0;
    this.state.balances.set(recipient, current + amount);
    this.state.totalSupply += amount;
    this.prints.push({ event: "mint", amount, recipient });
    return { ok: true, value: true };
  }

  burn(amount: number, owner: string): Result<boolean> {
    if (this.state.isPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== this.state.burner) return { ok: false, value: ERR_INVALID_BURNER };
    if (amount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    const current = this.state.balances.get(owner) || 0;
    if (current < amount) return { ok: false, value: ERR_INSUFFICIENT_BALANCE };
    this.state.balances.set(owner, current - amount);
    this.state.totalSupply -= amount;
    this.prints.push({ event: "burn", amount, owner });
    return { ok: true, value: true };
  }

  transfer(amount: number, sender: string, recipient: string, memo: string | null): Result<boolean> {
    if (this.state.isPaused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== sender) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (amount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    const senderBal = this.state.balances.get(sender) || 0;
    if (senderBal < amount) return { ok: false, value: ERR_INSUFFICIENT_BALANCE };
    const recipBal = this.state.balances.get(recipient) || 0;
    this.state.balances.set(sender, senderBal - amount);
    this.state.balances.set(recipient, recipBal + amount);
    this.prints.push({ event: "transfer", amount, sender, recipient, memo });
    return { ok: true, value: true };
  }

  approve(spender: string, amount: number, expiry: number | null): Result<boolean> {
    if (this.state.isPaused) return { ok: false, value: ERR_PAUSED };
    if (amount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    const key = `${this.caller}-${spender}`;
    this.state.allowances.set(key, amount);
    this.prints.push({ event: "approve", owner: this.caller, spender, amount, expiry });
    return { ok: true, value: true };
  }

  transferFrom(owner: string, recipient: string, amount: number): Result<boolean> {
    if (this.state.isPaused) return { ok: false, value: ERR_PAUSED };
    if (amount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    const key = `${owner}-${this.caller}`;
    const allowance = this.state.allowances.get(key) || 0;
    if (allowance < amount) return { ok: false, value: ERR_ALLOWANCE_EXCEEDED };
    const ownerBal = this.state.balances.get(owner) || 0;
    if (ownerBal < amount) return { ok: false, value: ERR_INSUFFICIENT_BALANCE };
    const recipBal = this.state.balances.get(recipient) || 0;
    this.state.balances.set(owner, ownerBal - amount);
    this.state.balances.set(recipient, recipBal + amount);
    this.state.allowances.set(key, allowance - amount);
    this.prints.push({ event: "transfer-from", owner, spender: this.caller, recipient, amount });
    return { ok: true, value: true };
  }
}

describe("TravelToken", () => {
  let contract: TravelTokenMock;

  beforeEach(() => {
    contract = new TravelTokenMock();
    contract.reset();
  });

  it("gets name successfully", () => {
    const result = contract.getName();
    expect(result.ok).toBe(true);
    expect(result.value).toBe("TravelToken");
  });

  it("gets symbol successfully", () => {
    const result = contract.getSymbol();
    expect(result.ok).toBe(true);
    expect(result.value).toBe("TRVT");
  });

  it("gets decimals successfully", () => {
    const result = contract.getDecimals();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(6);
  });

  it("mints tokens successfully", () => {
    const result = contract.mint(1000, "ST2RECIP");
    expect(result.ok).toBe(true);
    expect(contract.getBalance("ST2RECIP").value).toBe(1000);
    expect(contract.getTotalSupply().value).toBe(1000);
    expect(contract.prints).toEqual([{ event: "mint", amount: 1000, recipient: "ST2RECIP" }]);
  });

  it("rejects mint when paused", () => {
    contract.pauseContract();
    const result = contract.mint(1000, "ST2RECIP");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PAUSED);
  });

  it("rejects mint by non-minter", () => {
    contract.caller = "ST3FAKE";
    const result = contract.mint(1000, "ST2RECIP");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_MINTER);
  });

  it("rejects mint exceeding max supply", () => {
    contract.state.maxSupply = 1000;
    contract.mint(1000, "ST2RECIP");
    const result = contract.mint(1, "ST2RECIP");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_SUPPLY_EXCEEDED);
  });

  it("burns tokens successfully", () => {
    contract.mint(1000, "ST2OWNER");
    const result = contract.burn(500, "ST2OWNER");
    expect(result.ok).toBe(true);
    expect(contract.getBalance("ST2OWNER").value).toBe(500);
    expect(contract.getTotalSupply().value).toBe(500);
    expect(contract.prints[1]).toEqual({ event: "burn", amount: 500, owner: "ST2OWNER" });
  });

  it("rejects burn when paused", () => {
    contract.pauseContract();
    const result = contract.burn(500, "ST2OWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PAUSED);
  });

  it("rejects burn by non-burner", () => {
    contract.caller = "ST3FAKE";
    const result = contract.burn(500, "ST2OWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BURNER);
  });

  it("transfers tokens successfully", () => {
    contract.mint(1000, "ST2SENDER");
    contract.caller = "ST2SENDER";
    const result = contract.transfer(300, "ST2SENDER", "ST3RECIP", null);
    expect(result.ok).toBe(true);
    expect(contract.getBalance("ST2SENDER").value).toBe(700);
    expect(contract.getBalance("ST3RECIP").value).toBe(300);
    expect(contract.prints[1]).toEqual({ event: "transfer", amount: 300, sender: "ST2SENDER", recipient: "ST3RECIP", memo: null });
  });

  it("rejects transfer when paused", () => {
    contract.pauseContract();
    const result = contract.transfer(300, "ST2SENDER", "ST3RECIP", null);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PAUSED);
  });

  it("rejects transfer by non-sender", () => {
    const result = contract.transfer(300, "ST2SENDER", "ST3RECIP", null);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("approves allowance successfully", () => {
    const result = contract.approve("ST3SPENDER", 500, null);
    expect(result.ok).toBe(true);
    expect(contract.getAllowance("ST1OWNER", "ST3SPENDER").value).toBe(500);
    expect(contract.prints).toEqual([{ event: "approve", owner: "ST1OWNER", spender: "ST3SPENDER", amount: 500, expiry: null }]);
  });

  it("transfers from allowance successfully", () => {
    contract.mint(1000, "ST2OWNER");
    contract.caller = "ST2OWNER";
    contract.approve("ST3SPENDER", 400, null);
    contract.caller = "ST3SPENDER";
    const result = contract.transferFrom("ST2OWNER", "ST4RECIP", 200);
    expect(result.ok).toBe(true);
    expect(contract.getBalance("ST2OWNER").value).toBe(800);
    expect(contract.getBalance("ST4RECIP").value).toBe(200);
    expect(contract.getAllowance("ST2OWNER", "ST3SPENDER").value).toBe(200);
    expect(contract.prints[2]).toEqual({ event: "transfer-from", owner: "ST2OWNER", spender: "ST3SPENDER", recipient: "ST4RECIP", amount: 200 });
  });

  it("rejects transfer-from exceeding allowance", () => {
    contract.mint(1000, "ST2OWNER");
    contract.caller = "ST2OWNER";
    contract.approve("ST3SPENDER", 400, null);
    contract.caller = "ST3SPENDER";
    const result = contract.transferFrom("ST2OWNER", "ST4RECIP", 500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALLOWANCE_EXCEEDED);
  });

  it("sets token uri successfully", () => {
    const result = contract.setTokenUri("https://example.com");
    expect(result.ok).toBe(true);
    expect(contract.getTokenUri().value).toBe("https://example.com");
  });

  it("rejects set token uri by non-owner", () => {
    contract.caller = "ST3FAKE";
    const result = contract.setTokenUri("https://example.com");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("pauses and unpauses contract", () => {
    let result = contract.pauseContract();
    expect(result.ok).toBe(true);
    expect(contract.isContractPaused().value).toBe(true);
    result = contract.unpauseContract();
    expect(result.ok).toBe(true);
    expect(contract.isContractPaused().value).toBe(false);
  });

  it("sets minter and burner", () => {
    let result = contract.setMinter("ST4NEWMINTER");
    expect(result.ok).toBe(true);
    expect(contract.getMinter().value).toBe("ST4NEWMINTER");
    result = contract.setBurner("ST5NEWBURNER");
    expect(result.ok).toBe(true);
    expect(contract.getBurner().value).toBe("ST5NEWBURNER");
  });

  it("rejects set minter to invalid principal", () => {
    const result = contract.setMinter("ST1OWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PRINCIPAL);
  });
});