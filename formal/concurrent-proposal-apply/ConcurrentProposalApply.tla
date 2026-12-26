------------------- MODULE ConcurrentProposalApply -------------------
(***************************************************************************)
(* Two approved proposals of one page being applied at the same time.      *)
(*                                                                         *)
(* Code modelled: PageProposalService.apply and                            *)
(* PageReviewLock.holding in apps/backend/src/modules/pages.               *)
(*                                                                         *)
(* Applying is not one step: it reads the page, computes the page with the *)
(* proposal on it and writes that whole result. Two that read before       *)
(* either wrote both succeed, and the second writes the first one away.    *)
(* Lock is the fix: one page takes one apply at a time. The other tries    *)
(* again without queueing and reads only once the page is free, or gives   *)
(* up: staying idle while the page is held is a retry, Refuse is the last. *)
(*                                                                         *)
(* Left out: a direct edit of an unprotected page in the middle of an      *)
(* apply, and the state of the proposal itself, claimed by a conditional   *)
(* update.                                                                 *)
(***************************************************************************)
EXTENDS FiniteSets, Naturals

CONSTANTS
    Proposals,  \* each one changes a block of its own
    Lock        \* TRUE: one apply per page at a time (the fix)

VARIABLES
    page,     \* the changes the page holds
    seen,     \* what each apply read
    pc,       \* "idle", "read", "done" or "refused"
    holder    \* the applies holding the page

vars == <<page, seen, pc, holder>>

TypeOk ==
    /\ page \subseteq Proposals
    /\ seen \in [Proposals -> SUBSET Proposals]
    /\ pc \in [Proposals -> {"idle", "read", "done", "refused"}]
    /\ holder \subseteq Proposals

Init ==
    /\ page = {}
    /\ seen = [p \in Proposals |-> {}]
    /\ pc = [p \in Proposals |-> "idle"]
    /\ holder = {}

Read(p) ==
    /\ pc[p] = "idle"
    /\ ~(Lock /\ holder /= {})
    /\ holder' = holder \cup {p}
    /\ seen' = [seen EXCEPT ![p] = page]
    /\ pc' = [pc EXCEPT ![p] = "read"]
    /\ UNCHANGED page

Refuse(p) ==
    /\ pc[p] = "idle"
    /\ Lock /\ holder /= {}
    /\ pc' = [pc EXCEPT ![p] = "refused"]
    /\ UNCHANGED <<page, seen, holder>>

Write(p) ==
    /\ pc[p] = "read"
    /\ page' = seen[p] \cup {p}
    /\ holder' = holder \ {p}
    /\ pc' = [pc EXCEPT ![p] = "done"]
    /\ UNCHANGED seen

Next == \E p \in Proposals : Read(p) \/ Refuse(p) \/ Write(p)

Spec == Init /\ [][Next]_vars

(* Whatever was reported as applied is still on the page. *)
AppliedStays == \A p \in Proposals : pc[p] = "done" => p \in page

(* For the sanity configuration: two applies never both finish. *)
NeverBothApplied == Cardinality({p \in Proposals : pc[p] = "done"}) < 2

=============================================================================
