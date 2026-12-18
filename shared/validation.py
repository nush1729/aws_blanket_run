from typing import Literal, Annotated
from pydantic import BaseModel, ConfigDict, Field, model_validator

Count = Annotated[int, Field(ge=1, le=500)]
Version = Annotated[int, Field(ge=0)]
Sku = Literal["BLK", "AD-M", "AD-L", "CH-8Y", "CAP", "SOCK-M", "SOCK-L"]
Point = Annotated[str, Field(pattern="^P[1-9][0-9]{0,2}$")]
NeedId = Annotated[
    str, Field(pattern="^S[1-9][0-9]{0,2}~(BLK|AD-M|AD-L|CH-8Y|CAP|SOCK-M|SOCK-L)$")
]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Stock(Strict):
    point: Point
    sku: Sku
    sv: Version


class Intake(Stock):
    qty: Count


class Freeze(Stock):
    reason: Literal["COUNT_MISMATCH"]

    counted: Annotated[int, Field(ge=0, le=1000000)] | None = None


class NewPoint(Strict):
    name: Annotated[str, Field(min_length=2, max_length=40)]
    point: Annotated[str, Field(pattern="^P[1-5]$")]


class MappedSite(Strict):
    name: Annotated[str, Field(min_length=2, max_length=60)]
    zone: Annotated[str, Field(min_length=2, max_length=40)]
    lat: Annotated[float, Field(ge=-85, le=85, allow_inf_nan=False)]
    lng: Annotated[float, Field(ge=-180, le=180, allow_inf_nan=False)]


class Recount(Stock):
    counted: Annotated[int, Field(ge=0, le=1000000)]


class Reconcile(Recount):
    reason: Literal["VERIFIED_RECOUNT"]


class Need(Strict):
    site: Annotated[str, Field(pattern="^S[1-9][0-9]{0,2}$")]
    sku: Sku
    total: Count
    E: Literal[0, 0.6, 1]
    V: float = Field(default=0.5, ge=0, le=1)


class Edit(Strict):
    total: Annotated[int, Field(ge=0, le=500)]
    nv: Version
    reason: Literal["EXTERNAL_SUPPLY", "RECONFIRM", "UPDATED_COUNT"]


class Claim(Strict):
    point: Point
    need: NeedId
    qty: Count
    sv: Version
    nv: Version
    vv: Version


class Run(Strict):
    rv: Version


class Pickup(Run):
    actual: Count


class Delivery(Run):
    actual: Annotated[int, Field(ge=0, le=500)]
    need: NeedId
    reason: Literal["REFUSED", "INCOMPATIBLE"] | None = None

    @model_validator(mode="after")
    def reason_required(self):
        if not self.actual and not self.reason:
            raise ValueError("Reason required")
        return self


class Route(Run):
    routeRev: Version
    target: NeedId


class Accept(Route):
    qty: Count
    nv: Version
    origin: Annotated[str, Field(alias="from", pattern="^S[1-9][0-9]{0,2}$")]


class Decline(Route):
    reason: Literal["SHIFT_END"]


class Return(Run):
    qty: Count
    condition: Literal["GOOD", "DAMAGED"]


class Reason(Run):
    reason: Literal[
        "UNAVAILABLE", "RECEIVER_CLOSED", "BREAKDOWN", "COUNT_MISMATCH", "SHIFT_END"
    ]


class Availability(Strict):
    point: Point | None = None
    available: bool
    vv: Version


models = {
    "collection-points": NewPoint,
    "mapped-points": MappedSite,
    "shelters": MappedSite,
    "stock/recount": Recount,
    "stock/reconcile": Reconcile,
    "volunteers/me": Availability,
    "stock": Intake,
    "stock/freeze": Freeze,
    "needs": Need,
    "needs/{id}": Edit,
    "runs/claim": Claim,
    **{
        "runs/{id}/" + k: m
        for k, m in [
            ("pickup", Pickup),
            ("deliver", Delivery),
            ("cancel", Reason),
            ("incident", Reason),
            ("expire", Run),
            ("accept-route", Accept),
            ("decline-route", Decline),
            ("return-plan", Reason),
            ("return", Return),
        ]
    },
}
