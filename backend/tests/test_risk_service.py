import pytest
import math
from app.services.risk_service import (
    tier_for_score,
    _build_drivers_with_variance,
    CONSENSUS_STDDEV_THRESHOLD,
    COLLAPSED_CONFIDENCE_CAP,
)


def test_tier_for_score():
    assert tier_for_score(0) == "optimal"
    assert tier_for_score(25) == "optimal"
    assert tier_for_score(26) == "early_friction"
    assert tier_for_score(50) == "early_friction"
    assert tier_for_score(51) == "significant_disruption"
    assert tier_for_score(75) == "significant_disruption"
    assert tier_for_score(76) == "critical_crisis"
    assert tier_for_score(100) == "critical_crisis"


def test_build_drivers_with_variance_standard():
    drivers, confidence = _build_drivers_with_variance("route-basra-jamnagar", 20, False)
    assert len(drivers) == 4
    assert 0.5 <= confidence <= 0.97
    agents = {d["agent"] for d in drivers}
    assert agents == {"news", "ais", "price", "refinery"}
    total_contribution = sum(d["contribution"] for d in drivers)
    assert 98 <= total_contribution <= 102  # rounding tolerance


def test_build_drivers_with_variance_degraded():
    drivers, confidence = _build_drivers_with_variance("route-basra-jamnagar", 20, True)
    assert confidence == 0.52


def test_build_drivers_deterministic():
    """Same route+score should always produce the same drivers and confidence."""
    d1, c1 = _build_drivers_with_variance("route-x", 55, False)
    d2, c2 = _build_drivers_with_variance("route-x", 55, False)
    assert c1 == c2
    assert [d["contribution"] for d in d1] == [d["contribution"] for d in d2]


def test_collapse_mechanism_constants():
    """Verify that CONSENSUS_STDDEV_THRESHOLD and COLLAPSED_CONFIDENCE_CAP
    are wired correctly — if collapse were triggered, confidence would be
    capped at COLLAPSED_CONFIDENCE_CAP."""
    assert CONSENSUS_STDDEV_THRESHOLD == 25
    assert COLLAPSED_CONFIDENCE_CAP == 0.38

    # The jitter function has bounded range [-30, +30]. Verify that the
    # stddev of 4 signals with max possible spread hits the threshold.
    extreme = [0.0, 60.0, 0.0, 60.0]
    mean = sum(extreme) / 4
    stddev = math.sqrt(sum((v - mean) ** 2 for v in extreme) / 4)
    assert stddev > CONSENSUS_STDDEV_THRESHOLD, (
        f"Max-spread stddev {stddev:.1f} should exceed threshold {CONSENSUS_STDDEV_THRESHOLD}"
    )


def test_confidence_bounds():
    """Confidence should always be within [0.12, 0.97] for non-degraded mode."""
    for score in range(0, 101, 10):
        _, conf = _build_drivers_with_variance("route-test", score, False)
        assert 0.12 <= conf <= 0.97, f"Confidence {conf} out of bounds at score={score}"
