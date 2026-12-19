import BlockPermissions

/-
  Every small case, with the answer the Lean model gives. The TypeScript tests read the same list, so the
  implementation cannot drift from the model without a test failing.
-/

open BlockPermissions

def roleName : Role → String
  | .none => "none" | .reader => "reader" | .editor => "editor" | .full => "full"

def workspaceRoleName : WorkspaceRole → String
  | .admin => "ADMIN" | .worker => "WORKER" | .client => "CLIENT"

def viewerId : Nat := 1

def principalJson : Principal → String
  | .user id => s!"\{\"kind\":\"user\",\"userId\":\"user-{id}\"}"
  | .space => "{\"kind\":\"space\"}"

def entryJson (entry : Entry) : String :=
  s!"\{\"principal\":{principalJson entry.principal},\"role\":\"{roleName entry.role}\"}"

def ancestorJson (index : Nat) : Ancestor → String
  | none => s!"\{\"id\":\"block-{index}\",\"permissions\":null}"
  | some entries =>
    s!"\{\"id\":\"block-{index}\",\"permissions\":[{",".intercalate (entries.map entryJson)}]}"

def roles : List Role := [.none, .reader, .editor, .full]

/-- The shapes of permissions a block can declare, enough to cover who is listed and who is not. -/
def declarations : List Ancestor :=
  [none, some [], some [⟨.user viewerId, .reader⟩], some [⟨.user viewerId, .editor⟩], some [⟨.user viewerId, .full⟩],
    some [⟨.space, .reader⟩], some [⟨.space, .editor⟩], some [⟨.space, .full⟩],
    some [⟨.user 2, .full⟩], some [⟨.user viewerId, .none⟩, ⟨.space, .full⟩],
    some [⟨.user viewerId, .editor⟩, ⟨.space, .reader⟩]]

def chains : List (List Ancestor) :=
  [[]] ++ declarations.map (fun a => [a]) ++
    declarations.flatMap (fun a => declarations.map (fun b => [a, b]))

def workspaceRoles : List WorkspaceRole := [.admin, .worker, .client]

def main : IO Unit := do
  let mut lines : Array String := #[]
  for canReadSpace in [true, false] do
    for workspaceRole in workspaceRoles do
      for chain in chains do
        let ancestors := (chain.zipIdx.map fun (ancestor, index) => ancestorJson index ancestor)
        let role := resolve canReadSpace workspaceRole viewerId chain
        lines := lines.push
          s!"  \{\"canReadSpace\":{canReadSpace},\"workspaceRole\":\"{workspaceRoleName workspaceRole}\",\"chain\":[{",".intercalate ancestors}],\"role\":\"{roleName role}\"}"
  IO.println "["
  IO.println (",\n".intercalate lines.toList)
  IO.println "]"
