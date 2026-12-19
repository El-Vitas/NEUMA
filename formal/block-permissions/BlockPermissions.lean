/-
  The role a person holds on a block, and what it can never be.

  Mirrors `resolveBlockRole` in packages/shared/src/block/block.permissions.lib.ts. The theorems hold for every
  viewer and every chain of ancestors, not for the cases the tests happen to list.
-/

namespace BlockPermissions

inductive Role where
  | none | reader | editor | full
  deriving DecidableEq, Repr

def Role.rank : Role → Nat
  | .none => 0
  | .reader => 1
  | .editor => 2
  | .full => 3

inductive WorkspaceRole where
  | admin | worker | client
  deriving DecidableEq, Repr

/-- What the workspace role lets a person hold when nothing narrows it. -/
def ceiling : WorkspaceRole → Role
  | .admin => .full
  | .worker => .editor
  | .client => .reader

/-- The most an explicit grant can give: only a client is held below full. -/
def grantMax : WorkspaceRole → Role
  | .admin => .full
  | .worker => .full
  | .client => .reader

inductive Principal where
  | user (id : Nat)
  | space
  deriving DecidableEq, Repr

structure Entry where
  principal : Principal
  role : Role
  deriving Repr

/-- A block that declares permissions lists entries; one that declares nothing is `none`. -/
abbrev Ancestor := Option (List Entry)

def lowerOf (a b : Role) : Role := if a.rank ≤ b.rank then a else b

def isUser (userId : Nat) (entry : Entry) : Bool := entry.principal == .user userId

def isSpace (entry : Entry) : Bool := entry.principal == .space

/-- The entry with the person's name wins over the entry for the whole space. -/
def grantedRole (entries : List Entry) (userId : Nat) : Role :=
  match entries.find? (isUser userId) with
  | some entry => entry.role
  | none =>
    match entries.find? isSpace with
    | some entry => entry.role
    | none => .none

def declares (ancestor : Ancestor) : Bool := ancestor.isSome

/-- `chain` runs from the block up to the root. -/
def resolve (canReadSpace : Bool) (workspaceRole : WorkspaceRole) (userId : Nat) (chain : List Ancestor) : Role :=
  if canReadSpace = false then .none
  else
    match chain.find? declares with
    | some (some entries) => lowerOf (grantedRole entries userId) (grantMax workspaceRole)
    | _ => ceiling workspaceRole

def canRead (role : Role) : Bool := 1 ≤ role.rank
def canEdit (role : Role) : Bool := 2 ≤ role.rank
def canManage (role : Role) : Bool := 3 ≤ role.rank

/-! ### What always holds -/

theorem closed_space_is_none (workspaceRole : WorkspaceRole) (userId : Nat) (chain : List Ancestor) :
    resolve false workspaceRole userId chain = .none := by
  simp [resolve]

theorem nothing_declared_gives_the_ceiling (workspaceRole : WorkspaceRole) (userId : Nat) (chain : List Ancestor)
    (silent : ∀ ancestor ∈ chain, ancestor = none) :
    resolve true workspaceRole userId chain = ceiling workspaceRole := by
  have none_found : chain.find? declares = none := by
    rw [List.find?_eq_none]
    intro ancestor mem
    simp [declares, silent ancestor mem]
  simp [resolve, none_found]

theorem lowerOf_le_right (a b : Role) : (lowerOf a b).rank ≤ b.rank := by
  unfold lowerOf
  split <;> omega

theorem lowerOf_le_left (a b : Role) : (lowerOf a b).rank ≤ a.rank := by
  unfold lowerOf
  split <;> omega

/-- Whatever the chain, a person never holds more than the workspace lets a grant give them. -/
theorem never_above_what_a_grant_can_give (workspaceRole : WorkspaceRole) (userId : Nat) (chain : List Ancestor)
    (canReadSpace : Bool) :
    (resolve canReadSpace workspaceRole userId chain).rank ≤ (grantMax workspaceRole).rank ∨
      (resolve canReadSpace workspaceRole userId chain).rank ≤ (ceiling workspaceRole).rank := by
  unfold resolve
  split
  · left; simp [Role.rank]
  · split
    · rename_i entries _
      left; exact lowerOf_le_right _ _
    · right; exact Nat.le_refl _

/-- A client never edits and never manages a block, with any permissions anywhere in the chain. -/
theorem a_client_never_edits (userId : Nat) (chain : List Ancestor) (canReadSpace : Bool) :
    canEdit (resolve canReadSpace .client userId chain) = false ∧
      canManage (resolve canReadSpace .client userId chain) = false := by
  unfold resolve canEdit canManage
  split
  · simp [Role.rank]
  · split
    · rename_i entries _
      have bound : (lowerOf (grantedRole entries userId) (grantMax .client)).rank ≤ 1 := lowerOf_le_right _ _
      constructor
      · simp only [decide_eq_false_iff_not, Nat.not_le]
        omega
      · simp only [decide_eq_false_iff_not, Nat.not_le]
        omega
    · simp [ceiling, Role.rank]

/-- Blocks that declare nothing, put in front of the chain, change nothing. -/
theorem silent_blocks_in_front_change_nothing (workspaceRole : WorkspaceRole) (userId : Nat)
    (silent chain : List Ancestor) (allSilent : ∀ ancestor ∈ silent, ancestor = none) (canReadSpace : Bool) :
    resolve canReadSpace workspaceRole userId (silent ++ chain) = resolve canReadSpace workspaceRole userId chain := by
  have skip : (silent ++ chain).find? declares = chain.find? declares := by
    rw [List.find?_append]
    have none_found : silent.find? declares = none := by
      rw [List.find?_eq_none]
      intro ancestor mem
      simp [declares, allSilent ancestor mem]
    simp [none_found]
  simp [resolve, skip]

/-- The nearest block that declares decides; whatever lies above it does not matter. -/
theorem nearest_declaring_block_decides (workspaceRole : WorkspaceRole) (userId : Nat) (silent : List Ancestor)
    (entries : List Entry) (above : List Ancestor) (allSilent : ∀ ancestor ∈ silent, ancestor = none)
    (canReadSpace : Bool) :
    resolve canReadSpace workspaceRole userId (silent ++ some entries :: above) =
      resolve canReadSpace workspaceRole userId [some entries] := by
  have found : (silent ++ some entries :: above).find? declares = some (some entries) := by
    rw [List.find?_append]
    have none_found : silent.find? declares = none := by
      rw [List.find?_eq_none]
      intro ancestor mem
      simp [declares, allSilent ancestor mem]
    simp [none_found, declares]
  have alone : [some entries].find? declares = some (some entries) := by simp [declares]
  simp [resolve, found, alone]

/-- Managing implies editing, and editing implies reading. -/
theorem abilities_nest (role : Role) :
    (canManage role = true → canEdit role = true) ∧ (canEdit role = true → canRead role = true) := by
  cases role <;> simp [canManage, canEdit, canRead, Role.rank]

end BlockPermissions
