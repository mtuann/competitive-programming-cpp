// Checker for Oil: ./check <in> <sol-out> <brute-out>. With a brute answer, the outputs must be equal. On max tests
// (empty brute output) the answer must lie between the widest deposit and the total width, and equal the total
// width when every deposit contains a common x (then a vertical line hits them all; max shapes 1 and 3).
#include <algorithm>
#include <cstdio>
#include <fstream>
#include <vector>
using namespace std;
typedef long long ll;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]), bo(argv[3]);
    ll got;
    if (!(so >> got)) return 1;
    ll want;
    if (bo >> want) return got == want ? 0 : 1;
    int n;
    in >> n;
    ll total = 0, widest = 0, maxlo = -(1LL << 60), minhi = 1LL << 60;
    for (int i = 0; i < n; ++i) {
        ll a, b, y;
        in >> a >> b >> y;
        if (a > b) swap(a, b);
        total += b - a;
        widest = max(widest, b - a);
        maxlo = max(maxlo, a);
        minhi = min(minhi, b);
    }
    if (got < widest || got > total) return 1;
    if (maxlo <= minhi && got != total) return 1;
    return 0;
}
