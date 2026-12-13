# Publication verification · 13 December 2026

The public root returned HTTP 200 with exactly the tested single HTML bytes.
The local source replay passed 21 native groups, 136 browser assertions and
14 touch-emulation checks. Browser and touch checks load the matching HTML
through local HTTP and then disable networking for gameplay. Their scripts
remain in tools/. This does not claim direct public-HTTPS browser execution
or a physical iPad/Safari test.

The initial Pages activation permission failure in the prior report is
historical. Pages is now configured from main at /, and public byte readback
establishes publication. The previous unavailable state is retained in history.
