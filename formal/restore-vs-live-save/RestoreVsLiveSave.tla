---------------------- MODULE RestoreVsLiveSave ----------------------
(***************************************************************************)
(* Restoring an old version of a page while the live save cuts versions.   *)
(*                                                                         *)
(* Code modelled: PageBlockWriter.restore and PageVersionRepository.record *)
(* in apps/backend/src/modules/pages/infrastructure/persistence.           *)
(*                                                                         *)
(* A restore is not one step: it cuts a photo of the page as it is, writes *)
(* the old content over it, and cuts another photo. The live save runs on *)
(* its own timer in between. When it may fold what it finds into the      *)
(* latest version (same person, same editing stretch), it can overwrite    *)
(* the photo the restore just took. FoldGuard is the fix of 1.0.1: while  *)
(* a restore runs, the live save never folds.                              *)
(***************************************************************************)
EXTENDS Naturals, Sequences

CONSTANTS
    Contents,   \* the few distinct contents a page can hold
    FoldGuard,  \* TRUE: the live save does not fold during a restore (the fix)
    MaxVersions,
    MaxEdits

VARIABLES
    content,    \* what the page holds right now
    versions,   \* the history: a sequence of contents, oldest first
    edits,      \* how many edits happened, to keep the state space finite
    restoring,  \* a restore is running on the page
    pc,         \* where the restore is: "idle", "cut-before", "write", "cut-after", "done"
    target,     \* the content the restore writes back
    before      \* the content the page held when the restore started

vars == <<content, versions, edits, restoring, pc, target, before>>

Latest == IF versions = <<>> THEN "none" ELSE versions[Len(versions)]

TypeOk ==
    /\ content \in Contents
    /\ versions \in Seq(Contents)
    /\ restoring \in BOOLEAN
    /\ pc \in {"idle", "cut-before", "write", "cut-after", "done"}

Init ==
    /\ content \in Contents
    /\ versions = <<content>>
    /\ edits = 0
    /\ restoring = FALSE
    /\ pc = "idle"
    /\ target \in Contents
    /\ before = content

(* Whoever is writing changes the page. *)
Edit ==
    /\ edits < MaxEdits
    /\ \E next \in Contents : next /= content /\ content' = next
    /\ edits' = edits + 1
    /\ UNCHANGED <<versions, restoring, pc, target, before>>

(* The live save: cuts a version when the page differs from the latest. If the
   latest belongs to the same editing stretch and folding is allowed, it is
   overwritten instead of adding one. *)
LiveSave ==
    /\ content /= Latest
    /\ \/ \* a new stretch: a new version
          /\ Len(versions) < MaxVersions
          /\ versions' = Append(versions, content)
       \/ \* the same stretch: fold into the latest, unless a restore is running
          /\ ~(FoldGuard /\ restoring)
          /\ versions' = [versions EXCEPT ![Len(versions)] = content]
    /\ UNCHANGED <<content, edits, restoring, pc, target, before>>

(* The restore, one step at a time. It never folds. *)
RestoreStart ==
    /\ pc = "idle"
    /\ restoring' = TRUE
    /\ pc' = "cut-before"
    /\ UNCHANGED <<content, versions, edits, target, before>>

(* The first photo: what the page holds at this moment is what the restore
   replaces. *)
RestoreCutBefore ==
    /\ pc = "cut-before"
    /\ before' = content
    /\ IF content /= Latest /\ Len(versions) < MaxVersions
         THEN versions' = Append(versions, content)
         ELSE versions' = versions
    /\ pc' = "write"
    /\ UNCHANGED <<content, edits, restoring, target>>

RestoreWrite ==
    /\ pc = "write"
    /\ content' = target
    /\ pc' = "cut-after"
    /\ UNCHANGED <<versions, edits, restoring, target, before>>

RestoreCutAfter ==
    /\ pc = "cut-after"
    /\ IF content /= Latest /\ Len(versions) < MaxVersions
         THEN versions' = Append(versions, content)
         ELSE versions' = versions
    /\ restoring' = FALSE
    /\ pc' = "done"
    /\ UNCHANGED <<content, edits, target, before>>

Next ==
    \/ Edit
    \/ LiveSave
    \/ RestoreStart
    \/ RestoreCutBefore
    \/ RestoreWrite
    \/ RestoreCutAfter
    \/ (pc = "done" /\ UNCHANGED vars)

Spec == Init /\ [][Next]_vars

----------------------------------------------------------------------------
(* What must hold *)

(* At the moment a restore ends, the history holds what the page said when the
   restore began, so the person can go back to it, and it holds what the page
   says now (the restored content, or what somebody wrote over it meanwhile).
   Later edits fold into the latest version on purpose, so this is a property
   of the step that ends the restore, not of every state after it. *)
RestoreEnding == pc = "cut-after" /\ pc' = "done"

HistoryHolds(set, content_) == \E i \in 1..Len(set) : set[i] = content_

RestoreKeepsWhatItReplaced == [][RestoreEnding => HistoryHolds(versions', before)]_vars

RestoreRecordsWhatIsThere == [][RestoreEnding => HistoryHolds(versions', content')]_vars

(* Sanity: the restore can finish; without this the checks above could pass
   only because nothing ever reaches "done". *)
RestoreNeverFinishes == pc /= "done"

=============================================================================
