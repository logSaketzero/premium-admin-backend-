# Deposit List delegated Super Approval — UAT checklist

Run the SQL migration before this checklist. Use three accounts: a real Super
Admin, a normal Admin, and an Admin granted `deposit_list_super_approval`.

1. Normal Admin approves a fresh deposit. It remains pending/yellow until a
   second, different normal Admin approves it. The second approval makes it green.
2. Real Super Admin approves a fresh deposit. It becomes green immediately.
3. Real Super Admin grants the Deposit List Super Approval right to the selected
   Admin in Manage Admin Users > Rights. That Admin approves a fresh deposit and
   it becomes green immediately.
4. In the approver response/audit row, confirm the delegated approval stores
   `role = super_admin`, `authority_source = delegated_deposit_super`, and a
   `delegated_grant_id`.
5. Real Super Admin removes the right. Confirm the already-approved deposit in
   step 3 stays green and retains its saved delegated authority in the audit.
6. The same Admin approves a new deposit after removal. It is a normal Admin
   approval (yellow/pending until a second Admin approves).
7. Have an Admin approve a deposit normally, then grant that Admin the special
   right. Confirm their old approval is not converted to Super Admin approval;
   clicking the same row shows the safe explanatory message.
8. While the special right is active, confirm the delegated Admin can revoke
   only their own delegated approval. They cannot reverse a real Super Admin
   approval or another delegated Admin's approval.
9. Select several deposits for bulk approval. Confirm valid rows are processed
   with the current right per row; unsafe/conflicting rows remain unchanged and
   appear in `skipped`.
10. Log in as an ordinary Admin and call/save Manage Admin Rights with this
    permission selected. Confirm the API returns 403 and no assignment or grant
    audit record is created.
