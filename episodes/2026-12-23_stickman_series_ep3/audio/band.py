"""Loads EP.2's builder (which loads EP.1's), so EP.3 plays with the same instruments, motifs, fight sounds, mix and master."""
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
_sp = importlib.util.spec_from_file_location('ep2_audio', ROOT / 'episodes/2026-12-22_stickman_series_ep2/audio/build_audio.py')
A = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(A)
E, S, SR, N, blank, rg = A.E, A.S, A.SR, A.N, A.blank, A.rg
